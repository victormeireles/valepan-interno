import { SupabaseClient } from '@supabase/supabase-js';
import type { ChuvaRotulo, CortesClima } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import type { ControleMofoRepositorio } from '@/lib/services/controle-mofo-registro';
import type { Database } from '@/types/database';
import { ControleMofoConsulta } from './controle-mofo-consulta';

const PACOTES = 'controle_mofo_pacotes';
const OLHADAS = 'controle_mofo_olhadas';
const DIAS = 'controle_mofo_clima_dias';
const CONFIG = 'controle_mofo_clima_config';
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SITUACOES = ['em_observacao', 'mofou', 'encerrado'] as const;
type SituacaoPacote = (typeof SITUACOES)[number];
type OrigemClima = 'nutricao' | 'job';
type ErroDb = { message: string; code?: string } | null;

export type ClimaMofoJob = {
  data: string;
  tempMin: number;
  tempMax: number;
  chuvaMm: number;
  chuvaRotulo: ChuvaRotulo;
  calorForte: boolean;
};

type PacoteRow = {
  id: string;
  situacao: string;
  data_producao: string;
  data_mofo: string | null;
  foto_lancamento_path: string | null;
  foto_mofo_path: string | null;
};
type ClimaRow = {
  data: string;
  temp_min: number | string | null;
  temp_max: number | string | null;
  chuva_mm: number | string | null;
};
type CortesRow = {
  moderada_mm: number | string;
  forte_mm: number | string;
  calor_c: number | string;
};
type DiaRow = { temp_min: number | string | null };

function falhou(error: ErroDb, mensagem: string): void {
  if (error) throw new Error(`${mensagem}: ${error.message}`);
}

function linhas<T>(data: unknown): T[] {
  return Array.isArray(data) ? (data as T[]) : [];
}

function exigiuLinha(data: unknown, mensagem: string): void {
  if (linhas(data).length === 0) throw new Error(mensagem);
}

function numero(valor: number | string, campo: string): number {
  const lido = typeof valor === 'number' ? valor : Number(valor);
  if (!Number.isFinite(lido)) throw new Error(`Campo ${campo} inválido.`);
  return lido;
}

function diaCivil(valor: string): string {
  return valor.slice(0, 10);
}

function idDaFoto(fotoPath: string | null): string | null {
  const pasta = fotoPath?.split('/')[0] ?? '';
  return UUID.test(pasta) ? pasta : null;
}

function situacaoDe(valor: string): SituacaoPacote {
  if (SITUACOES.includes(valor as SituacaoPacote)) return valor as SituacaoPacote;
  throw new Error('Situação do pacote inválida.');
}

function preenchido(row: DiaRow): boolean {
  return row.temp_min != null && row.temp_min !== '';
}

function linhaClima(entrada: ClimaMofoJob, origem: OrigemClima, usuarioId: string | null) {
  return {
    data: entrada.data,
    temp_min: entrada.tempMin,
    temp_max: entrada.tempMax,
    chuva_mm: entrada.chuvaMm,
    chuva_rotulo: entrada.chuvaRotulo,
    calor_forte: entrada.calorForte,
    origem,
    atualizado_por: usuarioId,
    atualizado_em: new Date().toISOString(),
  };
}

export class ControleMofoRepository implements ControleMofoRepositorio {
  constructor(private readonly supabase?: SupabaseClient<Database>) {}

  private get db(): SupabaseClient {
    const client = this.supabase ?? supabaseClientFactory.createServiceRoleClient();
    return client as unknown as SupabaseClient;
  }

  async inserirPacote(entrada: {
    produtoId: string;
    dataProducao: string;
    observacao: string | null;
    fotoPath: string | null;
    criadoPor: string;
  }): Promise<{ id: string }> {
    // O upload ocorre antes do insert. A pasta da foto é o id do pacote.
    const id = idDaFoto(entrada.fotoPath);
    const { data, error } = await this.db
      .from(PACOTES)
      .insert({
        ...(id ? { id } : {}),
        produto_id: entrada.produtoId,
        data_producao: entrada.dataProducao,
        observacao_lancamento: entrada.observacao,
        foto_lancamento_path: entrada.fotoPath,
        criado_por: entrada.criadoPor,
      })
      .select('id')
      .single();
    falhou(error, 'Erro ao lançar pacote');
    return { id: (data as { id: string }).id };
  }

  async inserirOlhada(entrada: {
    pacoteId: string;
    usuarioId: string;
    olhadoEm: string;
    tipo: 'lancamento' | 'conforme' | 'mofo' | 'encerramento';
  }): Promise<void> {
    const { error } = await this.db.from(OLHADAS).insert({
      pacote_id: entrada.pacoteId,
      usuario_id: entrada.usuarioId,
      olhado_em: entrada.olhadoEm,
      tipo: entrada.tipo,
    });
    falhou(error, 'Erro ao registrar olhada');
  }

  async lerPacote(id: string): Promise<{
    id: string;
    situacao: SituacaoPacote;
    dataProducao: string;
    dataMofo: string | null;
    fotoLancamentoPath: string | null;
    fotoMofoPath: string | null;
  } | null> {
    const { data, error } = await this.db
      .from(PACOTES)
      .select('id, situacao, data_producao, data_mofo, foto_lancamento_path, foto_mofo_path')
      .eq('id', id)
      .maybeSingle();
    falhou(error, 'Erro ao ler pacote');
    if (!data) return null;
    const row = data as PacoteRow;
    return {
      id: row.id,
      situacao: situacaoDe(row.situacao),
      dataProducao: diaCivil(row.data_producao),
      dataMofo: row.data_mofo ? diaCivil(row.data_mofo) : null,
      fotoLancamentoPath: row.foto_lancamento_path,
      fotoMofoPath: row.foto_mofo_path,
    };
  }

  async atualizarLancamento(entrada: {
    id: string;
    produtoId: string;
    dataProducao: string;
    observacao: string | null;
    fotoPath: string | null;
  }): Promise<void> {
    const { data, error } = await this.db
      .from(PACOTES)
      .update({
        produto_id: entrada.produtoId,
        data_producao: entrada.dataProducao,
        observacao_lancamento: entrada.observacao,
        ...(entrada.fotoPath ? { foto_lancamento_path: entrada.fotoPath } : {}),
      })
      .eq('id', entrada.id)
      .select('id');
    falhou(error, 'Erro ao editar pacote');
    exigiuLinha(data, 'Erro ao editar pacote: pacote não encontrado.');
  }

  async excluirPacote(id: string): Promise<void> {
    const { data, error } = await this.db.from(PACOTES).delete().eq('id', id).select('id');
    falhou(error, 'Erro ao excluir pacote');
    exigiuLinha(data, 'Erro ao excluir pacote: pacote não encontrado.');
  }

  async marcarMofo(entrada: {
    id: string;
    dataMofo: string;
    observacao: string | null;
    fotoPath: string | null;
    tipo: 'mofo' | 'aspecto_visual' | 'outro';
    local: 'em_cima' | 'lateral' | 'embaixo' | 'dentro' | null;
  }): Promise<void> {
    const { data, error } = await this.db
      .from(PACOTES)
      .update({
        situacao: 'mofou',
        data_mofo: entrada.dataMofo,
        observacao_mofo: entrada.observacao,
        foto_mofo_path: entrada.fotoPath,
        nao_conformidade_tipo: entrada.tipo,
        mofo_local: entrada.local,
      })
      .eq('id', entrada.id)
      .select('id');
    falhou(error, 'Erro ao marcar mofo');
    exigiuLinha(data, 'Erro ao marcar mofo: pacote não encontrado.');
  }

  async marcarEncerrado(entrada: {
    id: string;
    motivo: 'nao_localizado' | 'parou_de_acompanhar';
    observacao: string | null;
  }): Promise<void> {
    const { data, error } = await this.db
      .from(PACOTES)
      .update({
        situacao: 'encerrado',
        encerramento_motivo: entrada.motivo,
        observacao_encerramento: entrada.observacao,
      })
      .eq('id', entrada.id)
      .select('id');
    falhou(error, 'Erro ao encerrar pacote');
    exigiuLinha(data, 'Erro ao encerrar pacote: pacote não encontrado.');
  }

  async salvarClima(entrada: {
    data: string;
    tempMin: number;
    tempMax: number;
    chuvaMm: number;
    chuvaRotulo: ChuvaRotulo;
    calorForte: boolean;
    usuarioId: string;
  }): Promise<void> {
    const { error } = await this.db.from(DIAS).upsert(
      linhaClima(entrada, 'nutricao', entrada.usuarioId),
      { onConflict: 'data' },
    );
    falhou(error, 'Erro ao salvar clima');
  }

  async limparClima(data: string): Promise<void> {
    const { error } = await this.db
      .from(DIAS)
      .update({
        temp_min: null,
        temp_max: null,
        chuva_mm: null,
        chuva_rotulo: null,
        calor_forte: null,
        origem: null,
        atualizado_em: new Date().toISOString(),
      })
      .eq('data', data);
    falhou(error, 'Erro ao limpar clima');
  }

  async lerCortes(): Promise<CortesClima> {
    const { data, error } = await this.db
      .from(CONFIG)
      .select('moderada_mm, forte_mm, calor_c')
      .eq('id', 1)
      .maybeSingle();
    falhou(error, 'Erro ao ler os cortes');
    if (!data) throw new Error('Erro ao ler os cortes: configuração ausente.');
    const row = data as CortesRow;
    return {
      moderadaMm: numero(row.moderada_mm, 'moderada_mm'),
      forteMm: numero(row.forte_mm, 'forte_mm'),
      calorC: numero(row.calor_c, 'calor_c'),
    };
  }

  async salvarCortes(cortes: CortesClima): Promise<void> {
    const { data, error } = await this.db
      .from(CONFIG)
      .update({
        moderada_mm: cortes.moderadaMm,
        forte_mm: cortes.forteMm,
        calor_c: cortes.calorC,
      })
      .eq('id', 1)
      .select('id');
    falhou(error, 'Erro ao salvar os cortes');
    exigiuLinha(data, 'Erro ao salvar os cortes: configuração ausente.');
  }

  async listarClimaPreenchido(): Promise<
    Array<{ data: string; tempMin: number; tempMax: number; chuvaMm: number }>
  > {
    const { data, error } = await this.db
      .from(DIAS)
      .select('data, temp_min, temp_max, chuva_mm')
      .not('temp_min', 'is', null)
      .not('temp_max', 'is', null)
      .not('chuva_mm', 'is', null)
      .order('data', { ascending: true });
    falhou(error, 'Erro ao listar clima');
    return linhas<ClimaRow>(data).map((row) => ({
      data: diaCivil(row.data),
      tempMin: numero(row.temp_min ?? '', 'temp_min'),
      tempMax: numero(row.temp_max ?? '', 'temp_max'),
      chuvaMm: numero(row.chuva_mm ?? '', 'chuva_mm'),
    }));
  }

  async salvarClimaJob(entrada: ClimaMofoJob): Promise<void> {
    if (await this.preencherDiaVazio(entrada)) return;
    const dia = await this.lerDia(entrada.data);
    if (!dia) {
      await this.inserirClimaJob(entrada);
      return;
    }
    if (!preenchido(dia)) await this.preencherDiaVazio(entrada);
  }

  private async preencherDiaVazio(entrada: ClimaMofoJob): Promise<boolean> {
    const { data, error } = await this.db
      .from(DIAS)
      .update(linhaClima(entrada, 'job', null))
      .eq('data', entrada.data)
      .is('temp_min', null)
      .is('temp_max', null)
      .is('chuva_mm', null)
      .select('data');
    falhou(error, 'Erro ao preencher clima do job');
    return linhas(data).length > 0;
  }

  private async lerDia(data: string): Promise<DiaRow | null> {
    const { data: row, error } = await this.db
      .from(DIAS)
      .select('temp_min')
      .eq('data', data)
      .maybeSingle();
    falhou(error, 'Erro ao ler clima');
    return (row as DiaRow | null) ?? null;
  }

  private async inserirClimaJob(entrada: ClimaMofoJob): Promise<void> {
    const { error } = await this.db.from(DIAS).insert(linhaClima(entrada, 'job', null));
    if (!error) return;
    if (error.code === '23505') {
      await this.preencherDiaVazio(entrada);
      return;
    }
    falhou(error, 'Erro ao gravar clima do job');
  }

  private consulta(): ControleMofoConsulta {
    return new ControleMofoConsulta(this.db);
  }

  listarPacotesLeitura() {
    return this.consulta().listarPacotes();
  }

  listarOlhadasLeitura(pacoteIds: string[]) {
    return this.consulta().listarOlhadas(pacoteIds);
  }

  listarNomesUsuarios(ids: string[]) {
    return this.consulta().listarNomes(ids);
  }

  listarClimaPorDatas(datas: string[]) {
    return this.consulta().listarClima(datas);
  }

  lerUltimaBuscaEm() {
    return this.consulta().lerUltimaBusca();
  }
}

export const controleMofoRepository = new ControleMofoRepository();
