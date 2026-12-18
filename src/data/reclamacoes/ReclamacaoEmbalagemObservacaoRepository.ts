import type { SupabaseClient } from '@supabase/supabase-js';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';

const DATAS_POR_CONSULTA = 80;

type NomeJoin = { nome: string } | { nome: string }[] | null;
type ObservacaoRow = {
  id: string;
  data_fabricacao: string;
  obs_embalagem: string | null;
  produto: NomeJoin;
};

export type EmbalagemObservacaoLeitura = {
  id: string;
  data: string;
  produtoNome: string;
  texto: string;
};

function mapObservacao(row: ObservacaoRow): EmbalagemObservacaoLeitura[] {
  const texto = row.obs_embalagem?.trim();
  if (!texto) return [];
  const produto = Array.isArray(row.produto) ? row.produto[0] : row.produto;
  return [
    {
      id: row.id,
      data: row.data_fabricacao.slice(0, 10),
      produtoNome: produto?.nome?.trim() || 'Produto',
      texto,
    },
  ];
}

/** Observações que a embalagem deixou nos lotes de cada dia de fabricação. */
export class ReclamacaoEmbalagemObservacaoRepository {
  constructor(private readonly supabase?: SupabaseClient) {}

  private get db(): SupabaseClient {
    return (this.supabase ??
      supabaseClientFactory.createServiceRoleClient()) as unknown as SupabaseClient;
  }

  async listPorDatas(datas: string[]): Promise<EmbalagemObservacaoLeitura[]> {
    const partes: string[][] = [];
    for (let i = 0; i < datas.length; i += DATAS_POR_CONSULTA) {
      partes.push(datas.slice(i, i + DATAS_POR_CONSULTA));
    }
    return (await Promise.all(partes.map((parte) => this.lerParte(parte)))).flat();
  }

  private async lerParte(datas: string[]): Promise<EmbalagemObservacaoLeitura[]> {
    const { data, error } = await this.db
      .from('embalagem_lotes')
      .select('id, data_fabricacao, obs_embalagem, produto:produtos!produto_id(nome)')
      .in('data_fabricacao', datas)
      .not('obs_embalagem', 'is', null)
      .neq('obs_embalagem', '')
      .order('produzido_em');
    if (error) {
      throw new Error(`Erro ao ler observações da embalagem: ${error.message}`);
    }
    return ((data ?? []) as unknown as ObservacaoRow[]).flatMap(mapObservacao);
  }
}
