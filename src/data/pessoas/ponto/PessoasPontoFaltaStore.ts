import type { SupabaseClient } from '@supabase/supabase-js';
import type { CoberturaBatidas } from '@/domain/pessoas/ponto/ponto-falta-avaliador';
import { addCalendarDaysISO, extractCalendarDate, getBrazilDateISOFromInstant } from '@/lib/utils/date-utils';

type Client = SupabaseClient;

export type AusenciasConhecidas = {
  /** Todas as faltas ativas, suspensão inclusive. */
  faltas: Map<string, string[]>;
  suspensoes: Map<string, string[]>;
  /** Faltas que alguém cancelou: não voltam a ser sugeridas nem lançadas. */
  descartadas: Map<string, string[]>;
  ferias: Map<string, PeriodoDb[]>;
};

export type PacoteFaltaPonto = AusenciasConhecidas & {
  batidas: Map<string, string[]>;
  cobertura: CoberturaBatidas | null;
};

type PeriodoDb = { inicio: string; volta: string };

/** A API devolve no máximo mil linhas por consulta. */
const PAGINA = 1000;

export class PessoasPontoFaltaStore {
  constructor(private readonly client: Client) {}

  async pacote(ids: string[], asOf: Date): Promise<PacoteFaltaPonto> {
    const anteontem = addCalendarDaysISO(getBrazilDateISOFromInstant(asOf), -2);
    const [ausencias, batidas, cobertura] = await Promise.all([
      this.ausencias(ids, asOf),
      this.batidas(ids, `${anteontem}T12:00:00-03:00`),
      this.cobertura(),
    ]);
    return { ...ausencias, batidas, cobertura };
  }

  /** De ontem a amanhã: a jornada em curso pode ter começado ontem ou abrir à meia-noite. */
  async ausencias(ids: string[], asOf: Date): Promise<AusenciasConhecidas> {
    if (ids.length === 0) {
      return { faltas: new Map(), suspensoes: new Map(), descartadas: new Map(), ferias: new Map() };
    }
    const hoje = getBrazilDateISOFromInstant(asOf);
    const ontem = addCalendarDaysISO(hoje, -1);
    const amanha = addCalendarDaysISO(hoje, 1);
    const [faltas, ferias] = await Promise.all([
      this.faltas(ids, [ontem, hoje, amanha]),
      this.ferias(ids, ontem, amanha),
    ]);
    return { ...faltas, ferias };
  }

  async jaBatiaAntes(colaboradorId: string, instante: number): Promise<boolean> {
    const { data, error } = await this.client
      .from('pessoas_ponto_batidas' as never)
      .select('id')
      .eq('colaborador_id', colaboradorId)
      .lt('batido_em', new Date(instante).toISOString())
      .limit(1);
    if (error) throw new Error(error.message);
    return (data ?? []).length > 0;
  }

  private async cobertura(): Promise<CoberturaBatidas | null> {
    const [primeira, ultima] = await Promise.all([this.extremo(true), this.extremo(false)]);
    return primeira && ultima ? { primeira, ultima } : null;
  }

  private async extremo(ascending: boolean): Promise<Date | null> {
    const { data, error } = await this.client
      .from('pessoas_ponto_batidas' as never)
      .select('batido_em')
      .order('batido_em', { ascending })
      .limit(1);
    if (error) throw new Error(error.message);
    const [linha] = (data ?? []) as { batido_em: string }[];
    return linha ? new Date(linha.batido_em) : null;
  }

  private async faltas(
    ids: string[],
    datas: string[],
  ): Promise<Pick<AusenciasConhecidas, 'faltas' | 'suspensoes' | 'descartadas'>> {
    const { data, error } = await this.client
      .from('pessoas_faltas' as never)
      .select('colaborador_id, data, classificacao, origem, cancelada_em')
      .in('colaborador_id', ids)
      .in('data', datas);
    if (error) throw new Error(error.message);
    const linhas = (data ?? []) as FaltaDb[];
    const ativas = linhas.filter((linha) => !linha.cancelada_em);
    return {
      faltas: this.porPessoa(ativas),
      suspensoes: this.porPessoa(ativas.filter((linha) => linha.classificacao === 'suspensao')),
      descartadas: this.porPessoa(linhas.filter((linha) => linha.cancelada_em && linha.origem !== 'suspensao')),
    };
  }

  private porPessoa(linhas: FaltaDb[]): Map<string, string[]> {
    const mapa = new Map<string, string[]>();
    for (const linha of linhas) {
      const lista = mapa.get(linha.colaborador_id) ?? [];
      lista.push(extractCalendarDate(linha.data));
      mapa.set(linha.colaborador_id, lista);
    }
    return mapa;
  }

  /** Lê todas as páginas: uma batida cortada viraria falta de quem veio trabalhar. */
  private async batidas(ids: string[], desde: string): Promise<Map<string, string[]>> {
    const mapa = new Map<string, string[]>();
    if (ids.length === 0) return mapa;
    for (let inicio = 0; ; inicio += PAGINA) {
      const { data, error } = await this.client
        .from('pessoas_ponto_batidas' as never)
        .select('colaborador_id, batido_em')
        .in('colaborador_id', ids)
        .gte('batido_em', new Date(desde).toISOString())
        .order('batido_em')
        .order('id')
        .range(inicio, inicio + PAGINA - 1);
      if (error) throw new Error(error.message);
      const linhas = (data ?? []) as { colaborador_id: string; batido_em: string }[];
      for (const linha of linhas) {
        const lista = mapa.get(linha.colaborador_id) ?? [];
        lista.push(linha.batido_em);
        mapa.set(linha.colaborador_id, lista);
      }
      if (linhas.length < PAGINA) return mapa;
    }
  }

  private async ferias(ids: string[], de: string, ate: string): Promise<Map<string, PeriodoDb[]>> {
    const mapa = new Map<string, PeriodoDb[]>();
    const { data, error } = await this.client
      .from('pessoas_ferias' as never)
      .select('colaborador_id, inicio, volta')
      .in('colaborador_id', ids)
      .is('cancelada_em', null)
      .lte('inicio', ate)
      .gt('volta', de);
    if (error) throw new Error(error.message);
    for (const row of (data ?? []) as { colaborador_id: string; inicio: string; volta: string }[]) {
      const lista = mapa.get(row.colaborador_id) ?? [];
      lista.push({ inicio: extractCalendarDate(row.inicio), volta: extractCalendarDate(row.volta) });
      mapa.set(row.colaborador_id, lista);
    }
    return mapa;
  }
}

type FaltaDb = {
  colaborador_id: string;
  data: string;
  classificacao: string;
  origem: string;
  cancelada_em: string | null;
};
