import type { SupabaseClient } from '@supabase/supabase-js';
import type { PontoPresencaStatus } from '@/domain/pessoas/ponto/ponto-presenca-motor';

export type PresencaAtual = {
  colaboradorId: string;
  codigo: string;
  nome: string;
  setorCodigo: string | null;
  setorNome: string;
  setorOrdem: number;
  status: PontoPresencaStatus;
  desde: string | null;
};

export type PresencaSincronizacao = { batidasEm: string | null; erro: string | null };

const SEM_SETOR = { codigo: null, nome: 'Sem setor', ordem: Number.MAX_SAFE_INTEGER };

/** Leitura da presença calculada na última sincronização. */
export class PessoasPresencaStore {
  constructor(private readonly client: SupabaseClient) {}

  async atual(): Promise<PresencaAtual[]> {
    const { data, error } = await this.client
      .from('pessoas_ponto_presenca_atual' as never)
      .select('colaborador_id, status, desde, pessoas_colaboradores(codigo, nome), pessoas_setores(codigo, nome, ordem)');
    if (error) throw new Error(error.message);
    return ((data ?? []) as PresencaDb[]).map((row) => {
      const pessoa = primeiro(row.pessoas_colaboradores);
      const setor = primeiro(row.pessoas_setores) ?? SEM_SETOR;
      return {
        colaboradorId: row.colaborador_id,
        codigo: pessoa?.codigo ?? '',
        nome: pessoa?.nome ?? '',
        setorCodigo: setor.codigo,
        setorNome: setor.nome,
        setorOrdem: setor.ordem ?? SEM_SETOR.ordem,
        status: row.status,
        desde: row.desde,
      };
    });
  }

  async sincronizacao(): Promise<PresencaSincronizacao> {
    const { data, error } = await this.client
      .from('pessoas_ponto_sync_estado' as never)
      .select('ultimo_batidas_em, ultimo_erro')
      .eq('id', 'default')
      .maybeSingle();
    if (error) throw new Error(error.message);
    const estado = data as { ultimo_batidas_em: string | null; ultimo_erro: string | null } | null;
    return { batidasEm: estado?.ultimo_batidas_em ?? null, erro: estado?.ultimo_erro ?? null };
  }

  async ativosSemVinculo(): Promise<number> {
    const { count, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .select('id', { count: 'exact', head: true })
      .eq('situacao', 'ativo')
      .is('rhid_person_id', null)
      .is('rhid_vinculo_origem', null);
    if (error) throw new Error(error.message);
    return count ?? 0;
  }
}

function primeiro<T>(valor: T | T[] | null): T | null {
  return Array.isArray(valor) ? valor[0] ?? null : valor;
}

type ColaboradorDb = { codigo: string; nome: string };
type SetorDb = { codigo: string; nome: string; ordem: number | null };

type PresencaDb = {
  colaborador_id: string;
  status: PontoPresencaStatus;
  desde: string | null;
  pessoas_colaboradores: ColaboradorDb | ColaboradorDb[] | null;
  pessoas_setores: SetorDb | SetorDb[] | null;
};
