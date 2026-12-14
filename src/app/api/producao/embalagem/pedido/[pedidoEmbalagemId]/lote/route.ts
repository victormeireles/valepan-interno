import { NextResponse } from 'next/server';

import { pedidoEmbalagemRepository } from '@/data/embalagem/PedidoEmbalagemRepository';
import {
  parseProducaoTurnoNumero,
  TURNO_INFORME_MESSAGE,
  TurnoNaoCadastradoError,
} from '@/domain/producao-turno/producao-turno-numero';
import type { ProducaoTurnoNumero } from '@/domain/producao-turno/producao-turno-types';
import type { EmbalagemLoteFotos } from '@/domain/types/embalagem-lote';
import type { Quantidade } from '@/domain/types/inventario';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { sessionUsuarioIdResolver } from '@/lib/auth/session-usuario-id-resolver';
import { PainelEtapaRevalidator } from '@/lib/painel/revalidate-painel-etapa';
import {
  embalagemLoteService,
  EstoqueResolverError,
  type EmbalagemLoteComConsumo,
} from '@/lib/services/embalagem-lote-service';
import { estoqueLoteService } from '@/lib/services/estoque-lote-service';
import { estoqueService } from '@/lib/services/estoque-service';
import { etapaReabrirService } from '@/lib/services/etapa-reabrir-service';
import { escolherFalhaEstoqueEmbalagem } from '@/lib/services/ordem-anterior-falha-estoque-embalagem';
import {
  decidirGravacaoEmbalagem,
  type RespostaGravacaoEmbalagem,
} from '@/lib/services/ordem-anterior-gravacao-embalagem';
import { ordemAnteriorLancamentoConsulta } from '@/lib/services/ordem-anterior-lancamento-consulta';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';
import { tiposEstoqueService } from '@/lib/services/tipos-estoque-service';
import { whatsAppNotificationService } from '@/lib/services/whatsapp-notification-service';

type CorpoLoteEmbalagem = {
  turno?: unknown;
  caixas?: unknown;
  pacotes?: unknown;
  unidades?: unknown;
  kg?: unknown;
  obsEmbalagem?: string;
  continuaProduzindo?: boolean;
  destinoConfirmado?: boolean;
  somenteVerificar?: boolean;
} & EmbalagemLoteFotos;

type PedidoLoteEmbalagem = {
  pedidoEmbalagemId: string;
  ordem: OrdemProducaoRecord;
  clienteNome: string;
  produtoNome: string;
  quantidade: Quantidade;
  obsEmbalagem: string;
  fotos: EmbalagemLoteFotos;
  continuaProduzindo: boolean;
  turno: ProducaoTurnoNumero;
  destinoConfirmado: boolean;
  somenteVerificar: boolean;
};

type NomesProdutoCliente = {
  clienteNome: string;
  produtoNome: string;
};

type RespostaEmbalagem = RespostaGravacaoEmbalagem<EmbalagemLoteComConsumo>;

export async function POST(
  request: Request,
  context: { params: Promise<{ pedidoEmbalagemId: string }> },
) {
  try {
    const pedido = await lerPedidoLoteEmbalagem(request, context);
    if (pedido instanceof NextResponse) return pedido;
    return await gravarLoteEmbalagem(pedido);
  } catch (error) {
    return responderErroLoteEmbalagem(error);
  }
}

async function lerPedidoLoteEmbalagem(
  request: Request,
  context: { params: Promise<{ pedidoEmbalagemId: string }> },
): Promise<PedidoLoteEmbalagem | NextResponse> {
  const { pedidoEmbalagemId } = await context.params;
  const body = (await request.json()) as CorpoLoteEmbalagem;
  const turno = parseProducaoTurnoNumero(body.turno);
  if (turno == null) {
    return NextResponse.json({ error: TURNO_INFORME_MESSAGE }, { status: 400 });
  }
  const quantidade = quantidadeDoCorpo(body);
  if (quantidade instanceof NextResponse) return quantidade;
  return carregarPedidoLote(pedidoEmbalagemId, body, turno, quantidade);
}

function quantidadeDoCorpo(body: CorpoLoteEmbalagem): Quantidade | NextResponse {
  const quantidade = {
    caixas: Number(body.caixas) || 0,
    pacotes: Number(body.pacotes) || 0,
    unidades: Number(body.unidades) || 0,
    kg: Number(body.kg) || 0,
  };
  if (temQuantidadeNegativa(quantidade)) {
    return NextResponse.json({ error: 'Valores não podem ser negativos' }, { status: 400 });
  }
  if (somaQuantidade(quantidade) <= 0) {
    return NextResponse.json(
      { error: 'Informe ao menos uma quantidade maior que zero (cx, pct, un ou kg).' },
      { status: 400 },
    );
  }
  return quantidade;
}

function temQuantidadeNegativa(quantidade: Quantidade): boolean {
  return (
    quantidade.caixas < 0 ||
    quantidade.pacotes < 0 ||
    quantidade.unidades < 0 ||
    quantidade.kg < 0
  );
}

function somaQuantidade(quantidade: Quantidade): number {
  return quantidade.caixas + quantidade.pacotes + quantidade.unidades + quantidade.kg;
}

async function carregarPedidoLote(
  pedidoEmbalagemId: string,
  body: CorpoLoteEmbalagem,
  turno: ProducaoTurnoNumero,
  quantidade: Quantidade,
): Promise<PedidoLoteEmbalagem | NextResponse> {
  const ordem = await pedidoEmbalagemRepository.findById(pedidoEmbalagemId);
  if (!ordem) {
    return NextResponse.json({ error: 'Pedido não encontrado' }, { status: 404 });
  }
  const nomes = await nomesDeProdutoECliente(ordem);
  if (nomes instanceof NextResponse) return nomes;
  return montarPedidoLote({ pedidoEmbalagemId, ordem, nomes, body, turno, quantidade });
}

async function nomesDeProdutoECliente(
  ordem: OrdemProducaoRecord,
): Promise<NomesProdutoCliente | NextResponse> {
  const productService = new SupabaseProductService();
  const [produto, tipo] = await Promise.all([
    productService.findById(ordem.produtoId),
    tiposEstoqueService.findById(ordem.tipoEstoqueId),
  ]);
  if (!produto || !tipo) {
    return NextResponse.json({ error: 'Cliente ou produto não encontrado' }, { status: 400 });
  }
  return { clienteNome: tipo.nome, produtoNome: produto.nome };
}

function montarPedidoLote(input: {
  pedidoEmbalagemId: string;
  ordem: OrdemProducaoRecord;
  nomes: NomesProdutoCliente;
  body: CorpoLoteEmbalagem;
  turno: ProducaoTurnoNumero;
  quantidade: Quantidade;
}): PedidoLoteEmbalagem {
  return {
    pedidoEmbalagemId: input.pedidoEmbalagemId,
    ordem: input.ordem,
    clienteNome: input.nomes.clienteNome,
    produtoNome: input.nomes.produtoNome,
    quantidade: input.quantidade,
    obsEmbalagem: input.body.obsEmbalagem || '',
    fotos: fotosDoCorpo(input.body),
    continuaProduzindo: input.body.continuaProduzindo ?? true,
    turno: input.turno,
    destinoConfirmado: input.body.destinoConfirmado === true,
    somenteVerificar: input.body.somenteVerificar === true,
  };
}

function fotosDoCorpo(body: CorpoLoteEmbalagem): EmbalagemLoteFotos {
  return {
    pacoteFotoUrl: body.pacoteFotoUrl || undefined,
    pacoteFotoId: body.pacoteFotoId || undefined,
    pacoteFotoUploadedAt: body.pacoteFotoUploadedAt || undefined,
    etiquetaFotoUrl: body.etiquetaFotoUrl || undefined,
    etiquetaFotoId: body.etiquetaFotoId || undefined,
    etiquetaFotoUploadedAt: body.etiquetaFotoUploadedAt || undefined,
    palletFotoUrl: body.palletFotoUrl || undefined,
    palletFotoId: body.palletFotoId || undefined,
    palletFotoUploadedAt: body.palletFotoUploadedAt || undefined,
  };
}

async function gravarLoteEmbalagem(pedido: PedidoLoteEmbalagem): Promise<NextResponse> {
  let loteId: string | undefined;
  try {
    const criado = await decidirECriarLoteEmbalagem(pedido);
    if (criado instanceof NextResponse) return criado;
    loteId = criado.id;
    return await responderLoteEmbalagemCriado(pedido, criado);
  } catch (error) {
    return responderFalhaDoLote(pedido, loteId, error);
  }
}

async function responderFalhaDoLote(
  pedido: PedidoLoteEmbalagem,
  loteId: string | undefined,
  error: unknown,
): Promise<NextResponse> {
  const loteCompensado = await compensarLoteSeCriado(loteId);
  const escolha = escolherFalhaEstoqueEmbalagem({
    etapaReaberta: pedido.ordem.embalagemFinalizada,
    loteCompensado,
    erroEstoque: descreverErroEstoque(error),
  });
  if (escolha.origem === 'reabertura') {
    return NextResponse.json({ error: escolha.error }, { status: escolha.status });
  }
  if (error instanceof EstoqueResolverError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  throw error;
}

function descreverErroEstoque(error: unknown): { status: number; error: string } {
  if (error instanceof EstoqueResolverError) {
    return { status: 400, error: error.message };
  }
  const mensagem = error instanceof Error ? error.message : 'Erro desconhecido';
  return { status: 500, error: mensagem };
}

async function decidirECriarLoteEmbalagem(
  pedido: PedidoLoteEmbalagem,
): Promise<EmbalagemLoteComConsumo | NextResponse> {
  const decisao = await decidirGravacaoEmbalagem({
    ordem: pedido.ordem,
    agora: new Date(),
    destinoConfirmado: pedido.destinoConfirmado,
    somenteVerificar: pedido.somenteVerificar,
    consulta: ordemAnteriorLancamentoConsulta,
    reabrir: (ordemId, etapa) => etapaReabrirService.reabrir(ordemId, etapa),
    criar: () => criarLoteEmbalagem(pedido),
  });
  if (semLoteCriado(decisao)) {
    return NextResponse.json(decisao.body, { status: decisao.status });
  }
  return decisao.body;
}

function semLoteCriado(
  decisao: RespostaEmbalagem,
): decisao is Exclude<RespostaEmbalagem, { status: 200; body: EmbalagemLoteComConsumo }> {
  return decisao.status !== 200 || 'seguir' in decisao.body || 'code' in decisao.body;
}

async function criarLoteEmbalagem(pedido: PedidoLoteEmbalagem): Promise<EmbalagemLoteComConsumo> {
  return embalagemLoteService.criarLotePorPedidoEmbalagem({
    pedidoEmbalagemId: pedido.pedidoEmbalagemId,
    clienteNome: pedido.clienteNome,
    produtoNome: pedido.produtoNome,
    quantidade: pedido.quantidade,
    obsEmbalagem: pedido.obsEmbalagem,
    fotos: pedido.fotos,
    continuaProduzindo: pedido.continuaProduzindo,
    turno: pedido.turno,
    criadoPor: await sessionUsuarioIdResolver.resolve(),
  });
}

async function responderLoteEmbalagemCriado(
  pedido: PedidoLoteEmbalagem,
  lote: EmbalagemLoteComConsumo,
): Promise<NextResponse> {
  await aplicarEstoqueEmbalagem(pedido, lote);
  await avisarEmbalagem(pedido);
  PainelEtapaRevalidator.run('embalagem');
  return NextResponse.json({
    message: 'Lote criado com sucesso',
    loteId: lote.id,
    insumoConsumo: lote.insumoConsumo,
  });
}

async function aplicarEstoqueEmbalagem(
  pedido: PedidoLoteEmbalagem,
  lote: EmbalagemLoteComConsumo,
): Promise<void> {
  const clienteEstoque =
    (await estoqueService.obterTipoEstoqueCliente(pedido.clienteNome)) ?? pedido.clienteNome;
  await estoqueLoteService.aplicarDelta({
    cliente: clienteEstoque,
    produto: pedido.produtoNome,
    delta: pedido.quantidade,
    origem: 'embalagem',
    embalagemLoteId: lote.id,
    dataFabricacao: lote.dataFabricacao,
  });
}

async function avisarEmbalagem(pedido: PedidoLoteEmbalagem): Promise<void> {
  try {
    await whatsAppNotificationService.notifyEmbalagemProduction({
      produto: pedido.produtoNome,
      cliente: pedido.clienteNome,
      quantidadeEmbalada: pedido.quantidade,
      metaOriginal: pedido.ordem.quantidade,
      isPartial: embalagemParcial(pedido),
      fotos: {
        pacoteFotoUrl: pedido.fotos.pacoteFotoUrl,
        etiquetaFotoUrl: pedido.fotos.etiquetaFotoUrl,
        palletFotoUrl: pedido.fotos.palletFotoUrl,
      },
      obsEmbalagem: pedido.obsEmbalagem || undefined,
    });
  } catch {
    // notificação opcional
  }
}

function embalagemParcial(pedido: PedidoLoteEmbalagem): boolean {
  return (
    pedido.quantidade.caixas < pedido.ordem.quantidade.caixas ||
    pedido.quantidade.pacotes < pedido.ordem.quantidade.pacotes
  );
}

async function compensarLoteSeCriado(loteId: string | undefined): Promise<boolean> {
  if (!loteId) return false;
  try {
    await embalagemLoteService.compensarLote(loteId);
    return true;
  } catch {
    return false;
  }
}

function responderErroLoteEmbalagem(error: unknown) {
  if (error instanceof TurnoNaoCadastradoError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const message = error instanceof Error ? error.message : 'Erro desconhecido';
  return NextResponse.json({ error: message }, { status: 500 });
}
