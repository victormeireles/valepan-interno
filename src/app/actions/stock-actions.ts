'use server';

import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';

import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { estoqueService } from '@/lib/services/estoque-service';
import { clientesService } from '@/lib/services/clientes-service';
import { saidaMovimentoService } from '@/lib/services/saida-movimento-service';
import { whatsAppNotificationService } from '@/lib/services/whatsapp-notification-service';
import { tiposEstoqueService } from '@/lib/services/tipos-estoque-service';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';
import { Quantidade } from '@/domain/types/inventario';
import { sessionUsuarioIdResolver } from '@/lib/auth/session-usuario-id-resolver';
import { estoqueLoteService } from '@/lib/services/estoque-lote-service';
import { erroLinhasContagem } from '@/domain/estoque/estoque-saldo-lote-calculo';
import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';

const quantidadeSchema = z.object({
  caixas: z.coerce.number().min(0),
  pacotes: z.coerce.number().min(0),
  unidades: z.coerce.number().min(0),
  kg: z.coerce.number().min(0),
});

const adjustStockSchema = z.object({
  estoqueNome: z.string().min(1),
  produto: z.string().min(1),
  linhas: z.array(z.object({
    dataFabricacao: z.string().regex(
      /^\d{4}-\d{2}-\d{2}$/,
      'Data de fabricação inválida.',
    ),
    quantidade: quantidadeSchema,
  })),
});

const registerOutflowSchema = z.object({
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dataFabricacao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  clienteDestino: z.string().min(1),
  produto: z.string().min(1),
  quantidade: quantidadeSchema.refine(
    (value) =>
      value.caixas > 0 ||
      value.pacotes > 0 ||
      value.unidades > 0 ||
      value.kg > 0,
    'Informe ao menos uma quantidade',
  ),
  observacao: z.string().optional(),
  estoqueOrigem: z.string().optional(),
  skipNotification: z.boolean().optional(),
});

const stockLocationSchema = z.object({
  estoqueNome: z.string().min(1),
});

const stockLotesSchema = z.object({
  tipoEstoqueId: z.string().trim().min(1).uuid(),
  produtoId: z.string().trim().min(1).uuid(),
});

const createStockSchema = z.object({
  estoqueNome: z.string().min(1),
  produto: z.string().min(1),
  quantidade: quantidadeSchema,
  action: z.enum(['add', 'replace']),
});

export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type RegisterOutflowInput = z.infer<typeof registerOutflowSchema>;
export type CreateStockInput = z.infer<typeof createStockSchema>;

export async function listStockLotesAction(
  input: z.infer<typeof stockLotesSchema>,
) {
  await requireInternoModulo('interno_estoque', 'ler');
  const payload = stockLotesSchema.parse(input);
  return estoqueLoteService.listarLotes(
    payload.tipoEstoqueId,
    payload.produtoId,
  );
}

export async function adjustStockAction(input: AdjustStockInput) {
  await requireInternoModulo('interno_estoque', 'editar');
  const payload = adjustStockSchema.parse(input);
  const produtoNormalizado = payload.produto.trim();
  const linhas = payload.linhas.map((linha) => ({
    ...linha,
    dataFabricacao: linha.dataFabricacao.trim(),
  }));
  const erro = erroLinhasContagem(linhas);
  if (erro) throw new Error(erro);
  const criadoPor = await sessionUsuarioIdResolver.resolve();
  const atualizado = await estoqueLoteService.registrarContagem({
    cliente: payload.estoqueNome,
    produto: produtoNormalizado,
    linhas,
    criadoPor,
  });

  revalidatePath('/api/painel/estoque');

  return { success: true, record: atualizado };
}

export async function registerOutflowAction(input: RegisterOutflowInput) {
  await requireInternoModulo('interno_estoque', 'editar');
  const payload = registerOutflowSchema.parse(input);
  const numeroLote = loteFromDataFabricacaoEtiqueta(payload.dataFabricacao);
  if (numeroLote === undefined) {
    throw new Error('Data de fabricação inválida.');
  }

  await saidaMovimentoService.registrarSaida({
    data: payload.data,
    dataFabricacao: payload.dataFabricacao,
    cliente: payload.clienteDestino,
    produto: payload.produto,
    quantidade: payload.quantidade,
  });

  revalidatePath('/api/painel/estoque');

  if (!payload.skipNotification) {
    await whatsAppNotificationService.notifySaidasProduction({
      produto: payload.produto,
      cliente: payload.clienteDestino,
      meta: payload.quantidade,
      realizado: payload.quantidade,
      data: payload.data,
      observacao: payload.observacao,
      origem: 'criada',
    });
  }

  return { success: true };
}

export async function getClientsForStockLocationAction(
  estoqueNome: string,
) {
  await requireInternoModulo('interno_estoque', 'ler');
  const { estoqueNome: nomeValidado } = stockLocationSchema.parse({
    estoqueNome,
  });
  const clientes = await clientesService.findByStockTypeName(nomeValidado);
  return clientes;
}

export async function checkStockExistsAction(
  estoqueNome: string,
  produto: string,
): Promise<{ exists: boolean; currentQuantity: Quantidade | null }> {
  await requireInternoModulo('interno_estoque', 'ler');
  const { estoqueNome: nomeValidado } = stockLocationSchema.parse({
    estoqueNome,
  });
  const produtoNormalizado = produto.trim();

  const estoqueAtual = await estoqueService.obterEstoqueCliente(nomeValidado);
  const registroExistente = estoqueAtual.find(
    (record) => record.produto.trim() === produtoNormalizado,
  );

  if (!registroExistente) {
    return { exists: false, currentQuantity: null };
  }

  return {
    exists: true,
    currentQuantity: registroExistente.quantidade,
  };
}

export async function createStockAction(input: CreateStockInput) {
  await requireInternoModulo('interno_estoque', 'editar');
  const payload = createStockSchema.parse(input);
  const produtoNormalizado = payload.produto.trim();
  const criadoPor = await sessionUsuarioIdResolver.resolve();

  if (payload.action === 'replace') {
    await estoqueService.definirQuantidadeAbsoluta({
      cliente: payload.estoqueNome,
      produto: produtoNormalizado,
      quantidade: payload.quantidade,
      criadoPor,
    });
  } else {
    await estoqueService.aplicarDelta({
      cliente: payload.estoqueNome,
      produto: produtoNormalizado,
      delta: payload.quantidade,
      criadoPor,
    });
  }

  revalidatePath('/api/painel/estoque');

  return { success: true };
}

export async function getStockTypesAction(): Promise<Array<{ nome: string }>> {
  await requireInternoModulo('interno_estoque', 'ler');
  const tipos = await tiposEstoqueService.listTiposEstoque();
  return tipos.map((tipo) => ({ nome: tipo.nome }));
}

export async function getProductsAction(): Promise<Array<{ nome: string }>> {
  await requireInternoModulo('interno_estoque', 'ler');
  const productService = new SupabaseProductService();
  const produtos = await productService.listProducts();
  return produtos.map((produto) => ({ nome: produto.nome }));
}


