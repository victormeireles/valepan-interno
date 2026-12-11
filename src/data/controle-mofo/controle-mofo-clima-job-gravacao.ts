import type { SupabaseClient } from '@supabase/supabase-js';
import type { ChuvaRotulo } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';

const DIAS = 'controle_mofo_clima_dias';

type ErroDb = { message: string; code?: string } | null;
type DiaRow = { temp_min: number | string | null };
type EntradaClima = {
  data: string;
  tempMin: number;
  tempMax: number;
  chuvaMm: number;
  chuvaRotulo: ChuvaRotulo;
  calorForte: boolean;
};

function falhou(error: ErroDb, mensagem: string): void {
  if (error) throw new Error(`${mensagem}: ${error.message}`);
}

function linhas(data: unknown): unknown[] {
  return Array.isArray(data) ? data : [];
}

function preenchido(row: DiaRow): boolean {
  return row.temp_min != null && row.temp_min !== '';
}

export function linhaClima(
  entrada: EntradaClima,
  origem: 'nutricao' | 'job',
  usuarioId: string | null,
) {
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

export async function gravarClimaJob(db: SupabaseClient, entrada: EntradaClima): Promise<void> {
  if (await preencherDiaVazio(db, entrada)) return;
  const dia = await lerDia(db, entrada.data);
  if (!dia) {
    await inserirClimaJob(db, entrada);
    return;
  }
  if (!preenchido(dia)) await preencherDiaVazio(db, entrada);
}

async function preencherDiaVazio(db: SupabaseClient, entrada: EntradaClima): Promise<boolean> {
  const { data, error } = await db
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

async function lerDia(db: SupabaseClient, data: string): Promise<DiaRow | null> {
  const { data: row, error } = await db.from(DIAS).select('temp_min').eq('data', data).maybeSingle();
  falhou(error, 'Erro ao ler clima');
  return (row as DiaRow | null) ?? null;
}

async function inserirClimaJob(db: SupabaseClient, entrada: EntradaClima): Promise<void> {
  const { error } = await db.from(DIAS).insert(linhaClima(entrada, 'job', null));
  if (!error) return;
  if (error.code === '23505') {
    await preencherDiaVazio(db, entrada);
    return;
  }
  falhou(error, 'Erro ao gravar clima do job');
}
