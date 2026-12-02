import {
  EstoqueSaldoLoteRepository,
  type AplicarMovimentosEstoqueLoteInput,
  type AplicarMovimentosEstoqueLoteResult,
  type EstoqueSaldoLote,
} from '@/data/estoque/EstoqueSaldoLoteRepository';
import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';
import {
  calcularSemLote,
  planejarContagem,
} from '@/domain/estoque/estoque-saldo-lote-calculo';
import {
  calcularDelta,
  criarQuantidadeZerada,
  somarQuantidades,
} from '@/domain/estoque/quantidade-calculo';
import type { EstoqueMovimentoOrigem } from '@/domain/types/estoque-db';
import type { EstoqueRecord, Quantidade } from '@/domain/types/inventario';

export type DeltaComLoteInput = {
  cliente: string;
  produto: string;
  delta: Quantidade;
  origem: EstoqueMovimentoOrigem;
  allowNegative?: boolean;
  dataFabricacao?: string | null;
  embalagemLoteId?: string | null;
  clienteDestino?: string | null;
  criadoPor?: string | null;
};

type EstoqueLoteGateway = {
  aplicar(
    input: AplicarMovimentosEstoqueLoteInput,
  ): Promise<AplicarMovimentosEstoqueLoteResult>;
  listar(tipoEstoqueId: string, produtoId: string): Promise<EstoqueSaldoLote[]>;
  resolverTipo(cliente: string): Promise<string>;
  resolverProduto(produto: string): Promise<string>;
  saldoAtual(tipoEstoqueId: string, produtoId: string): Promise<Quantidade>;
};

function quantidadeZerada(quantidade: Quantidade): boolean {
  return Object.values(quantidade).every((valor) => valor === 0);
}

function resolverNumeroLote(dataFabricacao: string | null): number | null {
  if (!dataFabricacao) return null;

  const numeroLote = loteFromDataFabricacaoEtiqueta(dataFabricacao);
  if (numeroLote === undefined) {
    throw new Error('Data de fabricação inválida.');
  }
  return numeroLote;
}

function criarRegistro(
  cliente: string,
  produto: string,
  quantidade: Quantidade,
): EstoqueRecord {
  return {
    cliente,
    produto,
    quantidade,
    atualizadoEm: new Date().toISOString(),
  };
}

export class EstoqueLoteService {
  constructor(private readonly gateway: EstoqueLoteGateway) {}

  async aplicarDelta(
    input: DeltaComLoteInput,
  ): Promise<EstoqueRecord & { movimentoId: string }> {
    const ids = await this.resolverIds(input.cliente, input.produto);
    const atual = await this.gateway.saldoAtual(ids.tipoEstoqueId, ids.produtoId);
    const saldo = somarQuantidades(
      atual,
      input.delta,
      input.allowNegative ?? false,
    );
    const delta = calcularDelta(atual, saldo);
    if (quantidadeZerada(delta)) {
      return { ...criarRegistro(input.cliente, input.produto, atual), movimentoId: '' };
    }

    const dataFabricacao = input.dataFabricacao?.trim() || null;
    const numeroLote = resolverNumeroLote(dataFabricacao);

    const resultado = await this.gateway.aplicar({
      ...ids,
      movimentos: [{
        delta,
        origem: input.origem,
        dataFabricacao,
        numeroLote,
        embalagemLoteId: input.embalagemLoteId,
        clienteDestino: input.clienteDestino,
        criadoPor: input.criadoPor,
      }],
    });
    return {
      ...criarRegistro(input.cliente, input.produto, resultado.saldo),
      movimentoId: resultado.movimentoIds[0] ?? '',
    };
  }

  async registrarContagem(input: {
    cliente: string;
    produto: string;
    linhas: { dataFabricacao: string; quantidade: Quantidade }[];
    criadoPor?: string | null;
  }): Promise<EstoqueRecord> {
    const ids = await this.resolverIds(input.cliente, input.produto);
    const [lotesAtuais, totalAtual] = await Promise.all([
      this.gateway.listar(ids.tipoEstoqueId, ids.produtoId),
      this.gateway.saldoAtual(ids.tipoEstoqueId, ids.produtoId),
    ]);
    const plano = planejarContagem({
      totalAtual,
      lotesAtuais,
      linhas: input.linhas,
    });
    if (plano.length === 0) {
      return criarRegistro(input.cliente, input.produto, totalAtual);
    }

    const resultado = await this.gateway.aplicar({
      ...ids,
      movimentos: plano.map((movimento) => ({
        ...movimento,
        origem: 'ajuste_manual',
        criadoPor: input.criadoPor,
      })),
    });
    return criarRegistro(input.cliente, input.produto, resultado.saldo);
  }

  async listarLotes(
    tipoEstoqueId: string,
    produtoId: string,
  ): Promise<{
    lotes: EstoqueSaldoLote[];
    semLote: Quantidade;
    total: Quantidade;
  }> {
    const [lotes, total] = await Promise.all([
      this.gateway.listar(tipoEstoqueId, produtoId),
      this.gateway.saldoAtual(tipoEstoqueId, produtoId),
    ]);
    return { lotes, semLote: calcularSemLote(total, lotes), total };
  }

  private async resolverIds(cliente: string, produto: string) {
    const [tipoEstoqueId, produtoId] = await Promise.all([
      this.gateway.resolverTipo(cliente),
      this.gateway.resolverProduto(produto),
    ]);
    return { tipoEstoqueId, produtoId };
  }
}

const loteRepository = new EstoqueSaldoLoteRepository();

export const estoqueLoteService = new EstoqueLoteService({
  aplicar: (input) => loteRepository.aplicar(input),
  listar: (tipoEstoqueId, produtoId) =>
    loteRepository.listar(tipoEstoqueId, produtoId),
  resolverTipo: async (cliente) => {
    const { estoqueResolverService } = await import('./estoque-resolver-service');
    return estoqueResolverService.resolveTipoEstoqueId(cliente);
  },
  resolverProduto: async (produto) => {
    const { estoqueResolverService } = await import('./estoque-resolver-service');
    return estoqueResolverService.resolveProdutoId(produto);
  },
  saldoAtual: async (tipoEstoqueId, produtoId) => {
    const { estoqueRepository } = await import(
      '@/data/estoque/EstoqueRepository'
    );
    const saldo = await estoqueRepository.findSaldo(tipoEstoqueId, produtoId);
    return saldo
      ? {
          caixas: saldo.caixas,
          pacotes: saldo.pacotes,
          unidades: saldo.unidades,
          kg: Number(saldo.kg),
        }
      : criarQuantidadeZerada();
  },
});
