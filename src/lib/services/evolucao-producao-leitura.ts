import { ordensForaDaJanela } from '@/domain/evolucao-producao/evolucao-leitura-janela';
import type { LancamentoBruto, PerdaBruta } from '@/domain/evolucao-producao/evolucao-tipos';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import {
  EVOLUCAO_SELECT,
  loteEmbalagem,
  loteEtapa,
  mapearOrdem,
  mapearPerda,
  mapearProduto,
  opcoesDe,
  paraContexto,
  type OrdemLinha,
  type ProdutoResumo,
} from './evolucao-producao-mapeamento';

export type EvolucaoBruta = {
  lancamentos: LancamentoBruto[];
  perdas: PerdaBruta[];
  ordens: ReturnType<typeof paraContexto>[];
  familias: { id: string; nome: string }[];
  produtos: { id: string; nome: string; familiaId: string | null }[];
};

type LimitesLeitura = {
  desdeIso: string;
  ateIso: string;
  origemDesde: string;
  origemAte: string;
};

export class EvolucaoProducaoLeitura {
  async carregar(limites: LimitesLeitura, incluirPerdas = true): Promise<EvolucaoBruta> {
    const [produtos, ferm, forno, emb, ordensJanela, perdas] = await Promise.all([
      this.produtos(),
      this.porIntervalo('fermentacao_lotes', EVOLUCAO_SELECT.etapa, limites),
      this.porIntervalo('forno_lotes', EVOLUCAO_SELECT.etapa, limites),
      this.porIntervalo('embalagem_lotes', EVOLUCAO_SELECT.embalagem, limites),
      this.ordensPorData(diaIso(limites.desdeIso), limites.origemAte),
      incluirPerdas ? this.perdas(limites.origemDesde, limites.origemAte) : Promise.resolve([]),
    ]);
    const ordens = await this.completarOrdens(ordensJanela, [...ferm, ...forno, ...emb]);
    const lotes = await this.lotesCompletos(ordensJanela, ferm, forno, emb, limites);
    return this.montar(produtos, ordens, lotes, perdas);
  }

  private async completarOrdens(
    janela: OrdemLinha[],
    lotes: Record<string, unknown>[],
  ): Promise<Map<string, OrdemLinha>> {
    const mapa = new Map(janela.map((ordem) => [ordem.id, ordem]));
    const faltantes = lotes
      .map((lote) => (lote.ordem_producao_id ? String(lote.ordem_producao_id) : ''))
      .filter((id) => id && !mapa.has(id));
    const extras = await this.ordensPorIds(faltantes);
    for (const ordem of extras) mapa.set(ordem.id, ordem);
    return mapa;
  }

  private async lotesCompletos(
    ordensJanela: OrdemLinha[],
    ferm: Record<string, unknown>[],
    forno: Record<string, unknown>[],
    emb: Record<string, unknown>[],
    limites: LimitesLeitura,
  ) {
    const descobertas = ordensForaDaJanela(ordensJanela, diaIso(limites.desdeIso), diaIso(limites.ateIso));
    if (!descobertas.length) return { ferm, forno, emb };
    const ids = descobertas.map((ordem) => ordem.id);
    const [fermExtra, fornoExtra, embExtra] = await Promise.all([
      this.porIdsFora('fermentacao_lotes', EVOLUCAO_SELECT.etapa, ids, limites),
      this.porIdsFora('forno_lotes', EVOLUCAO_SELECT.etapa, ids, limites),
      this.porIdsFora('embalagem_lotes', EVOLUCAO_SELECT.embalagem, ids, limites),
    ]);
    return { ferm: unir(ferm, fermExtra), forno: unir(forno, fornoExtra), emb: unir(emb, embExtra) };
  }

  private montar(
    produtos: ProdutoResumo[],
    ordens: Map<string, OrdemLinha>,
    lotes: { ferm: Record<string, unknown>[]; forno: Record<string, unknown>[]; emb: Record<string, unknown>[] },
    perdas: PerdaBruta[],
  ): EvolucaoBruta {
    const porId = new Map(produtos.map((produto) => [produto.id, produto]));
    const opcoes = opcoesDe(produtos);
    const lancamentos = [
      ...lotes.ferm.flatMap((row) => optional(loteEtapa(row, 'boleado', ordens, porId))),
      ...lotes.forno.flatMap((row) => optional(loteEtapa(row, 'assado', ordens, porId))),
      ...lotes.emb.map((row) => loteEmbalagem(row, ordens, porId)),
    ];
    return {
      lancamentos,
      perdas,
      ordens: [...ordens.values()].map((ordem) => paraContexto(ordem, porId.get(ordem.produtoId))),
      familias: opcoes.familias,
      produtos: opcoes.produtos,
    };
  }

  private async produtos(): Promise<ProdutoResumo[]> {
    const rows = await this.paginar(
      'produtos',
      'id, nome, ativo, produto_familia_id, produto_familias(nome_exibicao)',
      (query) => query.order('nome'),
    );
    return rows.map(mapearProduto);
  }

  private async porIntervalo(tabela: string, colunas: string, limites: LimitesLeitura) {
    return this.paginar(tabela, colunas, (query) =>
      query.gte('produzido_em', limites.desdeIso).lt('produzido_em', limites.ateIso).order('produzido_em'),
    );
  }

  private async porIdsFora(tabela: string, colunas: string, ids: string[], limites: LimitesLeitura) {
    const fora = `produzido_em.lt."${limites.desdeIso}",produzido_em.gte."${limites.ateIso}"`;
    return this.buscarEm(tabela, colunas, 'ordem_producao_id', ids, (query) => query.or(fora));
  }

  private async ordensPorData(desde: string, ate: string): Promise<OrdemLinha[]> {
    const rows = await this.paginar('ordens_producao', EVOLUCAO_SELECT.ordem, (query) =>
      query.gte('data_producao', desde).lte('data_producao', ate).order('data_producao'),
    );
    return rows.map(mapearOrdem);
  }

  private async ordensPorIds(ids: string[]): Promise<OrdemLinha[]> {
    const rows = await this.buscarEm('ordens_producao', EVOLUCAO_SELECT.ordem, 'id', ids);
    return rows.map(mapearOrdem);
  }

  private async perdas(desde: string, ate: string): Promise<PerdaBruta[]> {
    const rows = await this.paginar('producao_perdas', 'etapa, data, produto_id, quantidade', (query) =>
      query.gte('data', desde).lte('data', ate).order('data'),
    );
    return rows.map(mapearPerda);
  }

  private async buscarEm(
    tabela: string,
    colunas: string,
    coluna: string,
    ids: string[],
    restringir: (query: FiltroConsulta) => FiltroConsulta = (query) => query,
  ) {
    const unicos = [...new Set(ids.filter(Boolean))];
    const partes: Record<string, unknown>[] = [];
    for (let indice = 0; indice < unicos.length; indice += 80) {
      const bloco = unicos.slice(indice, indice + 80);
      partes.push(...(await this.paginar(tabela, colunas, (query) => restringir(query.in(coluna, bloco)))));
    }
    return partes;
  }

  private async paginar(
    tabela: string,
    colunas: string,
    aplicar: (query: FiltroConsulta) => FiltroConsulta,
  ): Promise<Record<string, unknown>[]> {
    const tamanho = 1000;
    const rows: Record<string, unknown>[] = [];
    for (let offset = 0; ; offset += tamanho) {
      const consulta = aplicar(this.consulta(tabela, colunas)).range(offset, offset + tamanho - 1);
      const { data, error } = await consulta;
      if (error) throw new Error(`Erro ao ler ${tabela}: ${error.message}`);
      const pagina = (data ?? []) as unknown as Record<string, unknown>[];
      rows.push(...pagina);
      if (pagina.length < tamanho) return rows;
    }
  }

  private consulta(tabela: string, colunas: string): FiltroConsulta {
    return supabaseClientFactory.createServiceRoleClient().from(tabela as never).select(colunas) as unknown as FiltroConsulta;
  }
}

type FiltroConsulta = {
  gte: (coluna: string, valor: string) => FiltroConsulta;
  lt: (coluna: string, valor: string) => FiltroConsulta;
  lte: (coluna: string, valor: string) => FiltroConsulta;
  in: (coluna: string, valores: string[]) => FiltroConsulta;
  or: (filtro: string) => FiltroConsulta;
  order: (coluna: string) => FiltroConsulta;
  range: (inicio: number, fim: number) => Promise<{ data: unknown[] | null; error: { message: string } | null }>;
};

function diaIso(iso: string): string {
  return iso.slice(0, 10);
}

function unir(base: Record<string, unknown>[], extra: Record<string, unknown>[]): Record<string, unknown>[] {
  const vistos = new Set(base.map((row) => String(row.id)));
  return [...base, ...extra.filter((row) => !vistos.has(String(row.id)))];
}

function optional<T>(valor: T | null): T[] {
  return valor ? [valor] : [];
}
