import type { SupabaseClient } from '@supabase/supabase-js';

export type ColaboradorVinculo = {
  id: string;
  codigo: string;
  nome: string;
  cpf: string | null;
  situacao: string;
  rhidPersonId: number | null;
  /** Alguém decidiu que esta pessoa não bate ponto: a sincronização não vincula de novo. */
  foraDoPonto: boolean;
};

export type RhidPessoaVinculo = {
  rhidPersonId: number;
  nome: string;
  cpf: string | null;
  temPis: boolean;
  ativo: boolean;
  departamento: string | null;
};

const RHID_STATUS_ATIVO = 1;
const COLUNAS_COLABORADOR = 'id, codigo, nome, cpf, situacao, rhid_person_id, rhid_vinculo_origem';

/**
 * Vínculo entre colaborador e pessoa do RHiD.
 * Origem "manual" sem pessoa do RHiD registra a decisão "não está no ponto".
 */
export class PessoasPontoVinculoStore {
  constructor(private readonly client: SupabaseClient) {}

  async colaboradores(): Promise<ColaboradorVinculo[]> {
    const { data, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .select(COLUNAS_COLABORADOR)
      .order('nome');
    if (error) throw new Error(error.message);
    return ((data ?? []) as ColaboradorDb[]).map(paraColaborador);
  }

  async colaborador(id: string): Promise<ColaboradorVinculo | null> {
    const { data, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .select(COLUNAS_COLABORADOR)
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? paraColaborador(data as ColaboradorDb) : null;
  }

  async pessoasRhid(): Promise<RhidPessoaVinculo[]> {
    const [pessoas, departamentos] = await Promise.all([
      this.client
        .from('pessoas_rhid_pessoas' as never)
        .select('rhid_person_id, nome, cpf, pis, status, rhid_department_id')
        .order('nome'),
      this.client.from('pessoas_rhid_departamentos' as never).select('rhid_department_id, nome'),
    ]);
    if (pessoas.error) throw new Error(pessoas.error.message);
    if (departamentos.error) throw new Error(departamentos.error.message);
    const nomes = new Map(
      ((departamentos.data ?? []) as DepartamentoDb[]).map((row) => [row.rhid_department_id, row.nome]),
    );
    return ((pessoas.data ?? []) as RhidDb[]).map((row) => ({
      rhidPersonId: row.rhid_person_id,
      nome: row.nome,
      cpf: row.cpf,
      temPis: Boolean(row.pis),
      ativo: row.status === RHID_STATUS_ATIVO,
      departamento: row.rhid_department_id == null ? null : (nomes.get(row.rhid_department_id) ?? null),
    }));
  }

  async cadastroSincronizadoEm(): Promise<string | null> {
    const { data, error } = await this.client
      .from('pessoas_ponto_sync_estado' as never)
      .select('ultimo_cadastro_em')
      .eq('id', 'default')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as { ultimo_cadastro_em: string | null } | null)?.ultimo_cadastro_em ?? null;
  }

  /** Devolve falso quando a pessoa já ganhou outro vínculo nesse meio-tempo. */
  async vincular(colaboradorId: string, rhidPersonId: number): Promise<boolean> {
    const { data, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .update({
        rhid_person_id: rhidPersonId,
        rhid_vinculo_em: new Date().toISOString(),
        rhid_vinculo_origem: 'manual',
      } as never)
      .eq('id', colaboradorId)
      .is('rhid_person_id', null)
      .select('id');
    if (error) throw new Error(error.message);
    return ((data ?? []) as unknown[]).length > 0;
  }

  async deixarPendente(colaboradorId: string): Promise<void> {
    await this.soltar(colaboradorId, { rhid_vinculo_em: null, rhid_vinculo_origem: null });
  }

  async marcarForaDoPonto(colaboradorId: string): Promise<void> {
    await this.soltar(colaboradorId, {
      rhid_vinculo_em: new Date().toISOString(),
      rhid_vinculo_origem: 'manual',
    });
  }

  private async soltar(colaboradorId: string, origem: Record<string, string | null>): Promise<void> {
    const { error } = await this.client
      .from('pessoas_colaboradores' as never)
      .update({ rhid_person_id: null, ...origem } as never)
      .eq('id', colaboradorId);
    if (error) throw new Error(error.message);
  }
}

function paraColaborador(row: ColaboradorDb): ColaboradorVinculo {
  return {
    id: row.id,
    codigo: row.codigo,
    nome: row.nome,
    cpf: row.cpf,
    situacao: row.situacao,
    rhidPersonId: row.rhid_person_id,
    foraDoPonto: row.rhid_person_id == null && row.rhid_vinculo_origem === 'manual',
  };
}

type ColaboradorDb = {
  id: string;
  codigo: string;
  nome: string;
  cpf: string | null;
  situacao: string;
  rhid_person_id: number | null;
  rhid_vinculo_origem: string | null;
};

type RhidDb = {
  rhid_person_id: number;
  nome: string;
  cpf: string | null;
  pis: string | null;
  status: number | null;
  rhid_department_id: number | null;
};

type DepartamentoDb = { rhid_department_id: number; nome: string };
