import type { SupabaseClient } from '@supabase/supabase-js';
import type { CoberturaBatidas } from '@/domain/pessoas/ponto/ponto-falta-sugestao';
import { addCalendarDaysISO, extractCalendarDate, getBrazilDateISOFromInstant } from '@/lib/utils/date-utils';

type Client = SupabaseClient;

export type AusenciasConhecidas = {
  faltas: Map<string, string[]>;
  ferias: Map<string, PeriodoDb[]>;
};

export type PacoteFaltaPonto = AusenciasConhecidas & {
  batidas: Map<string, string[]>;
  cobertura: CoberturaBatidas | null;
};

type PeriodoDb = { inicio: string; volta: string };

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
    if (ids.length === 0) return { faltas: new Map(), ferias: new Map() };
    const hoje = getBrazilDateISOFromInstant(asOf);
    const ontem = addCalendarDaysISO(hoje, -1);
    const amanha = addCalendarDaysISO(hoje, 1);
    const [faltas, ferias] = await Promise.all([
      this.faltas(ids, [ontem, hoje, amanha]),
      this.ferias(ids, ontem, amanha),
    ]);
    return { faltas, ferias };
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

  private async faltas(ids: string[], datas: string[]): Promise<Map<string, string[]>> {
    const mapa = new Map<string, string[]>();
    const { data, error } = await this.client
      .from('pessoas_faltas' as never)
      .select('colaborador_id, data')
      .in('colaborador_id', ids)
      .in('data', datas)
      .is('cancelada_em', null);
    if (error) throw new Error(error.message);
    for (const row of (data ?? []) as { colaborador_id: string; data: string }[]) {
      const lista = mapa.get(row.colaborador_id) ?? [];
      lista.push(extractCalendarDate(row.data));
      mapa.set(row.colaborador_id, lista);
    }
    return mapa;
  }

  private async batidas(ids: string[], desde: string): Promise<Map<string, string[]>> {
    const mapa = new Map<string, string[]>();
    const { data, error } = await this.client
      .from('pessoas_ponto_batidas' as never)
      .select('colaborador_id, batido_em')
      .in('colaborador_id', ids)
      .gte('batido_em', new Date(desde).toISOString());
    if (error) throw new Error(error.message);
    for (const row of (data ?? []) as { colaborador_id: string | null; batido_em: string }[]) {
      if (!row.colaborador_id) continue;
      const lista = mapa.get(row.colaborador_id) ?? [];
      lista.push(row.batido_em);
      mapa.set(row.colaborador_id, lista);
    }
    return mapa;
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
