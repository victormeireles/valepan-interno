import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import type { EtapaQuantidade } from '@/domain/producao-etapa/etapa-quantidade';

export type LoteRefLeve = {
  ordemProducaoId: string;
  produzidoEm: string;
};

export type TabelaLoteEtapa = 'fermentacao_lotes' | 'forno_lotes';

type LinhaRef = {
  ordem_producao_id: string | null;
  produzido_em: string | null;
};

type LinhaQuantidade = {
  ordem_producao_id: string | null;
  assadeiras: number | string | null;
  unidades: number | string | null;
};

export class ProducaoEtapaLoteConsultaLeve {
  constructor(private readonly tabela: TabelaLoteEtapa) {}

  async refsNoIntervalo(desdeIso: string, ateExclusiveIso: string): Promise<LoteRefLeve[]> {
    const { data, error } = await this.client()
      .from(this.tabela)
      .select('ordem_producao_id, produzido_em')
      .gte('produzido_em', desdeIso)
      .lt('produzido_em', ateExclusiveIso);
    if (error) {
      throw new Error(`Erro ao listar lotes por período: ${error.message}`);
    }
    return (data ?? []).flatMap((row) => refDeLinha(row as LinhaRef));
  }

  async somarPorOrdens(ordemIds: string[]): Promise<Map<string, EtapaQuantidade>> {
    const mapa = mapaQuantidadeZerada(ordemIds);
    if (ordemIds.length === 0) return mapa;
    const { data, error } = await this.client()
      .from(this.tabela)
      .select('ordem_producao_id, assadeiras, unidades')
      .in('ordem_producao_id', ordemIds);
    if (error) {
      throw new Error(`Erro ao somar lotes por ordem: ${error.message}`);
    }
    for (const row of data ?? []) {
      somarLinha(mapa, row as LinhaQuantidade);
    }
    return mapa;
  }

  private client() {
    return supabaseClientFactory.createServiceRoleClient();
  }
}

function mapaQuantidadeZerada(ordemIds: string[]): Map<string, EtapaQuantidade> {
  return new Map(ordemIds.map((id) => [id, { assadeiras: 0, unidades: 0 }]));
}

function refDeLinha(row: LinhaRef): LoteRefLeve[] {
  if (!row.ordem_producao_id || !row.produzido_em) return [];
  return [{ ordemProducaoId: row.ordem_producao_id, produzidoEm: row.produzido_em }];
}

function somarLinha(mapa: Map<string, EtapaQuantidade>, row: LinhaQuantidade): void {
  if (!row.ordem_producao_id) return;
  const atual = mapa.get(row.ordem_producao_id) ?? { assadeiras: 0, unidades: 0 };
  mapa.set(row.ordem_producao_id, {
    assadeiras: atual.assadeiras + Number(row.assadeiras || 0),
    unidades: atual.unidades + Number(row.unidades || 0),
  });
}
