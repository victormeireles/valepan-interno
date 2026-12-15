import type { SupabaseClient } from '@supabase/supabase-js';
import type { EstoqueMovimentoOrigem } from '@/domain/types/estoque-db';
import type { Quantidade } from '@/domain/types/inventario';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import type { Database, Json } from '@/types/database';

export type EstoqueSaldoLote = {
  dataFabricacao: string;
  numeroLote: number;
  quantidade: Quantidade;
};

export type SaldoLotePorData = {
  dataFabricacao: string;
  quantidade: Quantidade;
};

export type MovimentoEstoqueLote = {
  delta: Quantidade;
  origem: EstoqueMovimentoOrigem;
  dataFabricacao: string | null;
  numeroLote: number | null;
  embalagemLoteId?: string | null;
  clienteDestino?: string | null;
  criadoPor?: string | null;
};

export type AplicarMovimentosEstoqueLoteInput = {
  tipoEstoqueId: string;
  produtoId: string;
  movimentos: MovimentoEstoqueLote[];
};

export type AplicarMovimentosEstoqueLoteResult = {
  saldo: Quantidade;
  movimentoIds: string[];
};

type RpcResult = {
  caixas?: number;
  pacotes?: number;
  unidades?: number;
  kg?: number;
  movimentoIds?: string[];
};

export class EstoqueSaldoLoteRepository {
  constructor(private readonly client?: SupabaseClient<Database>) {}

  private get supabase(): SupabaseClient<Database> {
    return this.client ?? supabaseClientFactory.createServiceRoleClient();
  }

  async listar(
    tipoEstoqueId: string,
    produtoId: string,
  ): Promise<EstoqueSaldoLote[]> {
    const { data, error } = await this.supabase
      .from('estoque_saldo_lotes')
      .select('data_fabricacao, numero_lote, caixas, pacotes, unidades, kg')
      .eq('tipo_estoque_id', tipoEstoqueId)
      .eq('produto_id', produtoId)
      .order('data_fabricacao', { ascending: true });

    if (error) {
      throw new Error(`Erro ao listar lotes do estoque: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      dataFabricacao: row.data_fabricacao,
      numeroLote: row.numero_lote,
      quantidade: {
        caixas: row.caixas,
        pacotes: row.pacotes,
        unidades: row.unidades,
        kg: Number(row.kg),
      },
    }));
  }

  async listarPorProduto(produtoId: string): Promise<SaldoLotePorData[]> {
    const { data, error } = await this.supabase
      .from('estoque_saldo_lotes')
      .select('data_fabricacao, caixas, pacotes, unidades, kg')
      .eq('produto_id', produtoId);

    if (error) {
      throw new Error(`Erro ao listar lotes do estoque: ${error.message}`);
    }

    return (data ?? []).map((row) => ({
      dataFabricacao: row.data_fabricacao,
      quantidade: {
        caixas: row.caixas,
        pacotes: row.pacotes,
        unidades: row.unidades,
        kg: Number(row.kg),
      },
    }));
  }

  async aplicar(
    input: AplicarMovimentosEstoqueLoteInput,
  ): Promise<AplicarMovimentosEstoqueLoteResult> {
    const pMovimentos = input.movimentos.map((movimento) => ({
      deltaCaixas: movimento.delta.caixas,
      deltaPacotes: movimento.delta.pacotes,
      deltaUnidades: movimento.delta.unidades,
      deltaKg: movimento.delta.kg,
      origem: movimento.origem,
      dataFabricacao: movimento.dataFabricacao,
      numeroLote: movimento.numeroLote,
      embalagemLoteId: movimento.embalagemLoteId ?? null,
      clienteDestino: movimento.clienteDestino ?? null,
      criadoPor: movimento.criadoPor ?? null,
    })) as Json;
    const { data, error } = await this.supabase.rpc(
      'aplicar_movimentos_estoque_lote',
      {
        p_tipo_estoque_id: input.tipoEstoqueId,
        p_produto_id: input.produtoId,
        p_movimentos: pMovimentos,
      },
    );

    if (error) {
      throw new Error(`Erro ao aplicar movimentos por lote: ${error.message}`);
    }

    const resultado = (data ?? {}) as RpcResult;
    return {
      saldo: {
        caixas: Number(resultado.caixas ?? 0),
        pacotes: Number(resultado.pacotes ?? 0),
        unidades: Number(resultado.unidades ?? 0),
        kg: Number(resultado.kg ?? 0),
      },
      movimentoIds: resultado.movimentoIds ?? [],
    };
  }
}
