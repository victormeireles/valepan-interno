import type { SupabaseClient } from '@supabase/supabase-js';
import type { ChuvaRotulo } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import type { SituacaoPacote, TipoOlhada } from '@/domain/controle-mofo/controle-mofo-fila';
import { ControleMofoHoraEmbalagem } from '@/domain/controle-mofo/controle-mofo-hora';
import {
  ControleMofoNaoConformidade,
  type LocalMofo,
  type TipoNaoConformidade,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';

const PACOTES = 'controle_mofo_pacotes';
const OLHADAS = 'controle_mofo_olhadas';
const DIAS = 'controle_mofo_clima_dias';
const CONTEXTO = 'controle_mofo_dias';
const CONFIG = 'controle_mofo_clima_config';
const LOTE = 80;

const SELECT_PACOTE = `
id, produto_id, data_producao, hora_embalagem, situacao, foto_lancamento_path, observacao_lancamento,
data_mofo, foto_mofo_path, observacao_mofo, nao_conformidade_tipo, mofo_local,
encerramento_motivo, observacao_encerramento,
created_at, produto:produtos!produto_id(nome)
`.trim();

export type MotivoEncerramentoLeitura = 'nao_localizado' | 'parou_de_acompanhar';

export type PacoteMofoLeitura = {
  id: string;
  produtoId: string;
  produtoNome: string;
  dataProducao: string;
  horaEmbalagem: string | null;
  situacao: SituacaoPacote;
  criadoEm: string;
  fotoLancamentoPath: string | null;
  fotoMofoPath: string | null;
  observacaoLancamento: string | null;
  observacaoMofo: string | null;
  observacaoEncerramento: string | null;
  dataMofo: string | null;
  naoConformidadeTipo: TipoNaoConformidade | null;
  mofoLocais: LocalMofo[];
  encerramentoMotivo: MotivoEncerramentoLeitura | null;
};

export type OlhadaMofoLeitura = {
  id: string;
  pacoteId: string;
  usuarioId: string;
  olhadoEm: string;
  tipo: TipoOlhada;
};

export type UsuarioNomeLeitura = { id: string; nome: string };

export type ContextoDiaLeitura = { data: string; contexto: string };

export type ClimaDiaLeitura = {
  data: string;
  tempMin: number | null;
  tempMax: number | null;
  chuvaMm: number | null;
  chuvaRotulo: ChuvaRotulo | null;
  calorForte: boolean | null;
};

type ErroDb = { message: string } | null;
type NomeJoin = { nome?: string } | { nome?: string }[] | null;
type PacoteRow = {
  id: string;
  produto_id: string;
  data_producao: string;
  hora_embalagem: string | null;
  situacao: string;
  foto_lancamento_path: string | null;
  observacao_lancamento: string | null;
  data_mofo: string | null;
  foto_mofo_path: string | null;
  observacao_mofo: string | null;
  nao_conformidade_tipo: string | null;
  mofo_local: string[] | string | null;
  encerramento_motivo: string | null;
  observacao_encerramento: string | null;
  created_at: string;
  produto: NomeJoin;
};
type OlhadaRow = {
  id: string;
  pacote_id: string;
  usuario_id: string;
  olhado_em: string;
  tipo: string;
};
type ClimaRow = {
  data: string;
  temp_min: number | string | null;
  temp_max: number | string | null;
  chuva_mm: number | string | null;
  chuva_rotulo: string | null;
  calor_forte: boolean | null;
};

function falhou(error: ErroDb, mensagem: string): void {
  if (error) throw new Error(`${mensagem}: ${error.message}`);
}

function linhas<T>(data: unknown): T[] {
  return Array.isArray(data) ? (data as T[]) : [];
}

function texto(valor: unknown): string | null {
  return typeof valor === 'string' && valor.trim() ? valor : null;
}

function diaCivil(valor: unknown, mensagem: string): string {
  if (typeof valor !== 'string' || valor.length < 10) throw new Error(mensagem);
  return valor.slice(0, 10);
}

function nomeProduto(join: NomeJoin): string {
  const item = Array.isArray(join) ? join[0] : join;
  return item?.nome?.trim() || 'Produto';
}

function classificacaoDe(tipo: string | null, local: string[] | string | null): {
  naoConformidadeTipo: TipoNaoConformidade | null;
  mofoLocais: LocalMofo[];
} {
  if (!tipo) return { naoConformidadeTipo: null, mofoLocais: [] };
  const lista = Array.isArray(local) ? local : local ? [local] : [];
  const lido = new ControleMofoNaoConformidade().ler(tipo, lista);
  return { naoConformidadeTipo: lido.tipo, mofoLocais: lido.locais };
}

function situacaoDe(valor: string): SituacaoPacote {
  if (valor === 'em_observacao' || valor === 'mofou' || valor === 'encerrado') return valor;
  throw new Error('Situação do pacote inválida.');
}

function motivoDe(valor: string | null): MotivoEncerramentoLeitura | null {
  if (valor == null) return null;
  if (valor === 'nao_localizado' || valor === 'parou_de_acompanhar') return valor;
  throw new Error('Motivo de encerramento inválido.');
}

function tipoDe(valor: string): TipoOlhada {
  if (valor === 'lancamento' || valor === 'conforme' || valor === 'mofo' || valor === 'encerramento') {
    return valor;
  }
  throw new Error('Tipo de olhada inválido.');
}

function chuvaDe(valor: string | null): ChuvaRotulo | null {
  if (valor === 'sem_chuva' || valor === 'moderada' || valor === 'forte') return valor;
  return null;
}

function numeroOuNulo(valor: number | string | null): number | null {
  if (valor == null || valor === '') return null;
  const lido = typeof valor === 'number' ? valor : Number(valor);
  return Number.isFinite(lido) ? lido : null;
}

async function emLotes<T>(ids: string[], buscar: (parte: string[]) => Promise<T[]>): Promise<T[]> {
  const unicos = [...new Set(ids)];
  const saida: T[] = [];
  for (let i = 0; i < unicos.length; i += LOTE) {
    saida.push(...(await buscar(unicos.slice(i, i + LOTE))));
  }
  return saida;
}

export class ControleMofoConsulta {
  constructor(private readonly db: SupabaseClient) {}

  async listarPacotes(): Promise<PacoteMofoLeitura[]> {
    const { data, error } = await this.db
      .from(PACOTES)
      .select(SELECT_PACOTE)
      .order('data_producao', { ascending: false });
    falhou(error, 'Erro ao listar pacotes');
    return linhas<PacoteRow>(data).map((row) => this.pacoteDe(row));
  }

  async listarPacotesPorDatas(datas: string[]): Promise<PacoteMofoLeitura[]> {
    return emLotes(datas, async (parte) => {
      const { data, error } = await this.db
        .from(PACOTES)
        .select(SELECT_PACOTE)
        .in('data_producao', parte);
      falhou(error, 'Erro ao listar pacotes dos dias');
      return linhas<PacoteRow>(data).map((row) => this.pacoteDe(row));
    });
  }

  async listarOlhadas(pacoteIds: string[]): Promise<OlhadaMofoLeitura[]> {
    return emLotes(pacoteIds, (parte) => this.olhadasDoLote(parte));
  }

  async listarNomes(ids: string[]): Promise<UsuarioNomeLeitura[]> {
    // usuario_id aponta para public.usuarios.
    return emLotes(ids, (parte) => this.nomesDoLote(parte));
  }

  async listarClima(datas: string[]): Promise<ClimaDiaLeitura[]> {
    return emLotes(datas, (parte) => this.climaDoLote(parte));
  }

  async listarContextos(datas: string[]): Promise<ContextoDiaLeitura[]> {
    return emLotes(datas, (parte) => this.contextoDoLote(parte));
  }

  async lerUltimaBusca(): Promise<string | null> {
    const { data, error } = await this.db
      .from(CONFIG)
      .select('ultima_busca_em')
      .eq('id', 1)
      .maybeSingle();
    falhou(error, 'Erro ao ler a última busca');
    const row = data as { ultima_busca_em: string | null } | null;
    return row?.ultima_busca_em ?? null;
  }

  private async olhadasDoLote(pacoteIds: string[]): Promise<OlhadaMofoLeitura[]> {
    const { data, error } = await this.db
      .from(OLHADAS)
      .select('id, pacote_id, usuario_id, olhado_em, tipo')
      .in('pacote_id', pacoteIds);
    falhou(error, 'Erro ao listar olhadas');
    return linhas<OlhadaRow>(data).map((row) => ({
      id: row.id,
      pacoteId: row.pacote_id,
      usuarioId: row.usuario_id,
      olhadoEm: row.olhado_em,
      tipo: tipoDe(row.tipo),
    }));
  }

  private async nomesDoLote(ids: string[]): Promise<UsuarioNomeLeitura[]> {
    const { data, error } = await this.db.from('usuarios').select('id, nome').in('id', ids);
    falhou(error, 'Erro ao listar nomes');
    return linhas<{ id: string; nome: string }>(data).map((row) => ({
      id: row.id,
      nome: row.nome?.trim() || 'Sem nome',
    }));
  }

  private async contextoDoLote(datas: string[]): Promise<ContextoDiaLeitura[]> {
    const { data, error } = await this.db.from(CONTEXTO).select('data, contexto').in('data', datas);
    falhou(error, 'Erro ao listar o que houve no dia');
    return linhas<{ data: string; contexto: string }>(data).flatMap((row) => {
      const contexto = texto(row.contexto);
      if (!contexto) return [];
      return [{ data: diaCivil(row.data, 'Data do contexto inválida.'), contexto }];
    });
  }

  private async climaDoLote(datas: string[]): Promise<ClimaDiaLeitura[]> {
    const { data, error } = await this.db
      .from(DIAS)
      .select('data, temp_min, temp_max, chuva_mm, chuva_rotulo, calor_forte')
      .in('data', datas);
    falhou(error, 'Erro ao listar clima');
    return linhas<ClimaRow>(data).map((row) => this.climaDe(row));
  }

  private pacoteDe(row: PacoteRow): PacoteMofoLeitura {
    return {
      id: row.id,
      produtoId: row.produto_id,
      produtoNome: nomeProduto(row.produto),
      dataProducao: diaCivil(row.data_producao, 'Data de produção inválida.'),
      horaEmbalagem: new ControleMofoHoraEmbalagem().canonico(row.hora_embalagem),
      situacao: situacaoDe(row.situacao),
      criadoEm: row.created_at,
      fotoLancamentoPath: texto(row.foto_lancamento_path),
      fotoMofoPath: texto(row.foto_mofo_path),
      observacaoLancamento: texto(row.observacao_lancamento),
      observacaoMofo: texto(row.observacao_mofo),
      observacaoEncerramento: texto(row.observacao_encerramento),
      dataMofo: row.data_mofo ? diaCivil(row.data_mofo, 'Data da não conformidade inválida.') : null,
      ...classificacaoDe(row.nao_conformidade_tipo, row.mofo_local),
      encerramentoMotivo: motivoDe(row.encerramento_motivo),
    };
  }

  private climaDe(row: ClimaRow): ClimaDiaLeitura {
    return {
      data: diaCivil(row.data, 'Data de clima inválida.'),
      tempMin: numeroOuNulo(row.temp_min),
      tempMax: numeroOuNulo(row.temp_max),
      chuvaMm: numeroOuNulo(row.chuva_mm),
      chuvaRotulo: chuvaDe(row.chuva_rotulo),
      calorForte: typeof row.calor_forte === 'boolean' ? row.calor_forte : null,
    };
  }
}
