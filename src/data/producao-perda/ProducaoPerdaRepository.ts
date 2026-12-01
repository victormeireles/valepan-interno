import { mapOperacaoAutor, type AutorJoin } from '@/domain/auditoria/operacao-autor';
import {
  PERDA_SETOR_NOME,
  resolverSetor,
} from '@/domain/producao-perda/producao-perda-setor';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';

const LIMITE_BUSCA_PRODUTOS = 20;
const SELECT_PERDA_COM_JOINS =
  '*, turno:pessoas_turnos!turno_id(nome), produto:produtos!produto_id(nome), autor:usuarios!criado_por(nome)';

type NomeJoin = { nome: string } | { nome: string }[] | null | undefined;

type ProducaoPerdaRow = {
  id: string;
  etapa: ProducaoPerdaEtapa;
  data: string;
  turno_id: string;
  produto_id: string | null;
  quantidade: number | string;
  observacao: string | null;
  foto_url: string;
  foto_id: string;
  foto_uploaded_at: string;
  criado_por: string | null;
  created_at: string;
  turno?: NomeJoin;
  produto?: NomeJoin;
  autor?: AutorJoin;
};

type ProducaoPerdaInsertRow = Omit<
  ProducaoPerdaRow,
  'created_at' | 'turno' | 'produto' | 'autor'
>;

export type ProducaoPerdaRegistro = {
  id: string;
  etapa: ProducaoPerdaEtapa;
  data: string;
  turnoId: string;
  turnoNome: string;
  produtoId: string | null;
  produtoNome: string | null;
  quantidade: number;
  observacao: string | null;
  fotoUrl: string;
  fotoId: string;
  fotoUploadedAt: string;
  criadoPorNome: string | null;
  createdAt: string;
};

export type ProducaoPerdaGravacao = {
  etapa: ProducaoPerdaEtapa;
  data: string;
  turnoId: string;
  produtoId: string | null;
  quantidade: number;
  observacao: string | null;
  fotoUrl: string;
  fotoId: string;
  fotoUploadedAt: string;
};

export type ProducaoPerdaInsercao = ProducaoPerdaGravacao & {
  id: string;
  criadoPor: string | null;
};

export type ProducaoPerdaTurnoOpcao = { id: string; nome: string };

export type ResultadoTurnosDoSetor =
  | { ok: true; turnos: ProducaoPerdaTurnoOpcao[] }
  | { ok: false; mensagem: string };

export type ProducaoPerdaProdutoOpcao = { id: string; nome: string };

export interface ProducaoPerdaRepositoryPort {
  listar(etapa: ProducaoPerdaEtapa, inicio: string, fim: string): Promise<ProducaoPerdaRegistro[]>;
  turnosDoSetor(etapa: ProducaoPerdaEtapa): Promise<ResultadoTurnosDoSetor>;
  produtoEstaAtivo(produtoId: string): Promise<boolean | null>;
  buscarProdutos(termo: string): Promise<ProducaoPerdaProdutoOpcao[]>;
  buscarPorId(id: string): Promise<ProducaoPerdaRegistro | null>;
  inserir(entrada: ProducaoPerdaInsercao): Promise<ProducaoPerdaRegistro>;
  atualizar(id: string, entrada: ProducaoPerdaGravacao): Promise<ProducaoPerdaRegistro>;
  excluir(id: string): Promise<void>;
}

function nomeDoJoin(join: NomeJoin): string | null {
  const aninhado = Array.isArray(join) ? join[0] : join;
  return aninhado?.nome ?? null;
}

function paraRegistro(row: ProducaoPerdaRow): ProducaoPerdaRegistro {
  const autor = mapOperacaoAutor(row.criado_por, row.autor);
  return {
    id: row.id,
    etapa: row.etapa,
    data: row.data,
    turnoId: row.turno_id,
    turnoNome: nomeDoJoin(row.turno) ?? '',
    produtoId: row.produto_id,
    produtoNome: nomeDoJoin(row.produto),
    quantidade: Number(row.quantidade),
    observacao: row.observacao,
    fotoUrl: row.foto_url,
    fotoId: row.foto_id,
    fotoUploadedAt: row.foto_uploaded_at,
    criadoPorNome: autor.criadoPorNome,
    createdAt: row.created_at,
  };
}

function paraLinhaGravacao(entrada: ProducaoPerdaGravacao) {
  return {
    etapa: entrada.etapa,
    data: entrada.data,
    turno_id: entrada.turnoId,
    produto_id: entrada.produtoId,
    quantidade: entrada.quantidade,
    observacao: entrada.observacao,
    foto_url: entrada.fotoUrl,
    foto_id: entrada.fotoId,
    foto_uploaded_at: entrada.fotoUploadedAt,
  };
}

function escaparLike(termo: string): string {
  return termo.replace(/[\\%_]/g, '\\$&');
}

export class ProducaoPerdaRepository implements ProducaoPerdaRepositoryPort {
  private get supabase() {
    return supabaseClientFactory.createServiceRoleClient();
  }

  async listar(
    etapa: ProducaoPerdaEtapa,
    inicio: string,
    fim: string,
  ): Promise<ProducaoPerdaRegistro[]> {
    const { data, error } = await this.supabase
      .from('producao_perdas' as never)
      .select(SELECT_PERDA_COM_JOINS)
      .eq('etapa', etapa)
      .gte('data', inicio)
      .lte('data', fim)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) throw new Error(`Erro ao listar perdas: ${error.message}`);
    return ((data ?? []) as unknown as ProducaoPerdaRow[]).map(paraRegistro);
  }

  async turnosDoSetor(etapa: ProducaoPerdaEtapa): Promise<ResultadoTurnosDoSetor> {
    const { data: setores, error: erroSetores } = await this.supabase
      .from('pessoas_setores' as never)
      .select('id, nome, ativo')
      .eq('ativo', true)
      .eq('nome', PERDA_SETOR_NOME[etapa]);
    if (erroSetores) throw new Error(`Erro ao buscar setores: ${erroSetores.message}`);
    const setor = resolverSetor(
      etapa,
      (setores ?? []) as unknown as { id: string; nome: string; ativo: boolean }[],
    );
    if (!setor.ok) return setor;
    const { data: turnos, error } = await this.supabase
      .from('pessoas_turnos' as never)
      .select('id, nome')
      .eq('setor_id', setor.setorId)
      .eq('ativo', true)
      .order('nome');
    if (error) throw new Error(`Erro ao buscar turnos: ${error.message}`);
    return { ok: true, turnos: (turnos ?? []) as unknown as ProducaoPerdaTurnoOpcao[] };
  }

  async produtoEstaAtivo(produtoId: string): Promise<boolean | null> {
    const { data, error } = await this.supabase
      .from('produtos')
      .select('ativo')
      .eq('id', produtoId)
      .maybeSingle();
    if (error) throw new Error(`Erro ao buscar produto: ${error.message}`);
    return data ? data.ativo === true : null;
  }

  async buscarProdutos(termo: string): Promise<ProducaoPerdaProdutoOpcao[]> {
    const termoLimpo = termo.trim();
    if (termoLimpo.length === 0) return [];
    const { data, error } = await this.supabase
      .from('produtos')
      .select('id, nome')
      .eq('ativo', true)
      .ilike('nome', `%${escaparLike(termoLimpo)}%`)
      .order('nome')
      .limit(LIMITE_BUSCA_PRODUTOS);
    if (error) throw new Error(`Erro ao buscar produtos: ${error.message}`);
    return (data ?? []) as ProducaoPerdaProdutoOpcao[];
  }

  async buscarPorId(id: string): Promise<ProducaoPerdaRegistro | null> {
    const { data, error } = await this.supabase
      .from('producao_perdas' as never)
      .select(SELECT_PERDA_COM_JOINS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(`Erro ao buscar perda: ${error.message}`);
    return data ? paraRegistro(data as unknown as ProducaoPerdaRow) : null;
  }

  async inserir(entrada: ProducaoPerdaInsercao): Promise<ProducaoPerdaRegistro> {
    const linha: ProducaoPerdaInsertRow = {
      id: entrada.id,
      ...paraLinhaGravacao(entrada),
      criado_por: entrada.criadoPor,
    };
    const { data, error } = await this.supabase
      .from('producao_perdas' as never)
      .insert(linha as never)
      .select(SELECT_PERDA_COM_JOINS)
      .single();
    if (error) throw new Error(`Erro ao inserir perda: ${error.message}`);
    return paraRegistro(data as unknown as ProducaoPerdaRow);
  }

  async atualizar(id: string, entrada: ProducaoPerdaGravacao): Promise<ProducaoPerdaRegistro> {
    const { data, error } = await this.supabase
      .from('producao_perdas' as never)
      .update({ ...paraLinhaGravacao(entrada), updated_at: new Date().toISOString() } as never)
      .eq('id', id)
      .select(SELECT_PERDA_COM_JOINS)
      .single();
    if (error) throw new Error(`Erro ao atualizar perda: ${error.message}`);
    return paraRegistro(data as unknown as ProducaoPerdaRow);
  }

  async excluir(id: string): Promise<void> {
    const { error } = await this.supabase
      .from('producao_perdas' as never)
      .delete()
      .eq('id', id);
    if (error) throw new Error(`Erro ao remover perda: ${error.message}`);
  }
}

export const producaoPerdaRepository = new ProducaoPerdaRepository();
