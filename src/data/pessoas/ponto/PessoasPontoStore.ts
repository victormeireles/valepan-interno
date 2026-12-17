import type { SupabaseClient } from '@supabase/supabase-js';
import type { PontoPresencaStatus } from '@/domain/pessoas/ponto/ponto-presenca-motor';
import type { PontoTipoBatida } from '@/domain/pessoas/ponto/ponto-tipo-batida';
import type { VinculoAuto } from '@/domain/pessoas/ponto/rhid-vinculo-matcher';

export type RhidPessoaCache = {
  rhidPersonId: number;
  nome: string;
  cpf: string | null;
  pis: string | null;
  rhidDepartmentId: number | null;
  status: number;
};

export type ColaboradorVinculoRow = {
  id: string;
  nome: string;
  cpf: string | null;
  situacao: string;
  rhidPersonId: number | null;
};

export type BatidaGravacao = {
  colaboradorId: string | null;
  rhidPersonId: number;
  batidoEm: string;
  tipo: PontoTipoBatida;
  deviceId: number | null;
  nsr: number | null;
};

export type PresencaGravacao = {
  colaboradorId: string;
  rhidPersonId: number;
  status: PontoPresencaStatus;
  setorId: string | null;
  desde: string | null;
};

export type VinculadoPresenca = {
  id: string;
  codigo: string;
  nome: string;
  situacao: string;
  rhidPersonId: number;
  dataDesligamento: string | null;
  temPis: boolean;
};

type Client = SupabaseClient;

export class PessoasPontoStore {
  constructor(private readonly client: Client) {}

  async salvarPessoas(pessoas: RhidPessoaCache[]): Promise<void> {
    if (pessoas.length === 0) return;
    const linhas = pessoas.map((pessoa) => ({
      rhid_person_id: pessoa.rhidPersonId,
      nome: pessoa.nome,
      cpf: pessoa.cpf,
      pis: pessoa.pis,
      rhid_department_id: pessoa.rhidDepartmentId,
      status: pessoa.status,
      synced_at: new Date().toISOString(),
    }));
    const { error } = await this.client.from('pessoas_rhid_pessoas' as never).upsert(linhas as never, {
      onConflict: 'rhid_person_id',
    });
    if (error) throw new Error(error.message);
  }

  async salvarDepartamentos(departamentos: { id: number; nome: string }[]): Promise<void> {
    if (departamentos.length === 0) return;
    const linhas = departamentos.map((departamento) => ({
      rhid_department_id: departamento.id,
      nome: departamento.nome,
      synced_at: new Date().toISOString(),
    }));
    const { error } = await this.client.from('pessoas_rhid_departamentos' as never).upsert(linhas as never, {
      onConflict: 'rhid_department_id',
    });
    if (error) throw new Error(error.message);
  }

  async listarColaboradores(): Promise<ColaboradorVinculoRow[]> {
    const { data, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .select('id, nome, cpf, situacao, rhid_person_id');
    if (error) throw new Error(error.message);
    return ((data ?? []) as ColaboradorDb[]).map((row) => ({
      id: row.id,
      nome: row.nome,
      cpf: row.cpf,
      situacao: row.situacao,
      rhidPersonId: row.rhid_person_id,
    }));
  }

  /** Origem já preenchida sem vínculo é decisão de alguém ("não está no ponto"): não vincula por cima. */
  async aplicarAutos(autos: VinculoAuto[]): Promise<number> {
    const agora = new Date().toISOString();
    let aplicados = 0;
    for (const auto of autos) {
      const { data, error } = await this.client
        .from('pessoas_colaboradores' as never)
        .update({
          rhid_person_id: auto.rhidPersonId,
          rhid_vinculo_em: agora,
          rhid_vinculo_origem: 'cpf_auto',
        } as never)
        .eq('id', auto.colaboradorId)
        .is('rhid_person_id', null)
        .is('rhid_vinculo_origem', null)
        .select('id');
      if (error) throw new Error(error.message);
      aplicados += ((data ?? []) as unknown[]).length;
    }
    return aplicados;
  }
}

type ColaboradorDb = {
  id: string;
  nome: string;
  cpf: string | null;
  situacao: string;
  rhid_person_id: number | null;
};
