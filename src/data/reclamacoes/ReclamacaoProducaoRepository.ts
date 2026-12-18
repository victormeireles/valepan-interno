import type { SupabaseClient } from '@supabase/supabase-js';
import { pacotesEmCaixas } from '@/domain/reclamacoes/reclamacao-caixas';
import { inicioDaSemana } from '@/domain/reclamacoes/reclamacao-painel-periodo';
import type {
  CaixasEmbaladasSemana,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';

const PAGINA = 1000;
const LOTE_SELECT =
  'data_fabricacao, caixas, pacotes, produto:produtos!produto_id(box_units, package_units)';

type ProdutoJoin = { box_units: number | null; package_units: number | null };
type LoteRow = {
  data_fabricacao: string;
  caixas: number | null;
  pacotes: number | null;
  produto: ProdutoJoin | ProdutoJoin[] | null;
};

function caixasDoLote(row: LoteRow): number {
  const produto = Array.isArray(row.produto) ? row.produto[0] : row.produto;
  const avulsas = pacotesEmCaixas(row.pacotes ?? 0, {
    unidadesPorCaixa: produto?.box_units ?? null,
    unidadesPorPacote: produto?.package_units ?? null,
  });
  return (row.caixas ?? 0) + (avulsas ?? 0);
}

/** Caixas embaladas por semana de fabricação. */
export class ReclamacaoProducaoRepository {
  constructor(private readonly supabase?: SupabaseClient) {}

  private get db(): SupabaseClient {
    return (this.supabase ??
      supabaseClientFactory.createServiceRoleClient()) as unknown as SupabaseClient;
  }

  async listSemanal(
    periodo: ReclamacaoPeriodo,
    produtoId: string | null,
  ): Promise<CaixasEmbaladasSemana[]> {
    const total = await this.contar(periodo, produtoId);
    const paginas = await Promise.all(
      Array.from({ length: Math.ceil(total / PAGINA) }, (_, i) =>
        this.lerPagina(periodo, produtoId, i * PAGINA),
      ),
    );
    return this.somar(paginas.flat());
  }

  private async contar(
    { inicio, fim }: ReclamacaoPeriodo,
    produtoId: string | null,
  ): Promise<number> {
    let query = this.db
      .from('embalagem_lotes')
      .select('id', { count: 'exact', head: true })
      .gte('data_fabricacao', inicio)
      .lte('data_fabricacao', fim);
    if (produtoId) query = query.eq('produto_id', produtoId);
    const { count, error } = await query;
    if (error) throw new Error(`Erro ao contar caixas embaladas: ${error.message}`);
    return count ?? 0;
  }

  private async lerPagina(
    { inicio, fim }: ReclamacaoPeriodo,
    produtoId: string | null,
    offset: number,
  ): Promise<LoteRow[]> {
    let query = this.db
      .from('embalagem_lotes')
      .select(LOTE_SELECT)
      .gte('data_fabricacao', inicio)
      .lte('data_fabricacao', fim);
    if (produtoId) query = query.eq('produto_id', produtoId);
    const { data, error } = await query
      .order('id')
      .range(offset, offset + PAGINA - 1);
    if (error) throw new Error(`Erro ao ler caixas embaladas: ${error.message}`);
    return (data ?? []) as unknown as LoteRow[];
  }

  private somar(rows: LoteRow[]): CaixasEmbaladasSemana[] {
    const somas = new Map<string, number>();
    for (const row of rows) {
      const semana = inicioDaSemana(row.data_fabricacao.slice(0, 10));
      somas.set(semana, (somas.get(semana) ?? 0) + caixasDoLote(row));
    }
    return [...somas].map(([semana, caixas]) => ({ semana, caixas }));
  }
}

export const reclamacaoProducaoRepository = new ReclamacaoProducaoRepository();
