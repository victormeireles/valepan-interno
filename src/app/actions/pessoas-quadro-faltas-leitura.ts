import { FaltaQuadroRecente, type FaltaQuadroDia } from '@/domain/pessoas/falta-quadro-recente';
import type { PeriodoMarcado } from '@/domain/pessoas/falta-periodo-marca';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { extractCalendarDate } from '@/lib/utils/date-utils';

type ServiceClient = ReturnType<typeof supabaseClientFactory.createServiceRoleClient>;

type FaltaRow = {
  data: string;
  classificacao: string;
  medida: string | null;
  anexo_storage_path: string | null;
  pessoas_colaboradores: { codigo: string } | { codigo: string }[] | null;
};

export async function mapaFaltasRecentes(
  client: ServiceClient,
  hoje: string,
): Promise<Map<string, PeriodoMarcado[]>> {
  const recente = new FaltaQuadroRecente();
  const { inicio, fim } = recente.periodo(hoje);
  const { data, error } = await client
    .from('pessoas_faltas' as never)
    .select('data, classificacao, medida, anexo_storage_path, pessoas_colaboradores(codigo)')
    .gte('data', inicio)
    .lte('data', fim)
    .is('cancelada_em', null);
  if (error) throw new Error(error.message);
  return recente.porCodigo(((data ?? []) as FaltaRow[]).map(paraDia));
}

function paraDia(row: FaltaRow): FaltaQuadroDia {
  const pessoa = Array.isArray(row.pessoas_colaboradores)
    ? row.pessoas_colaboradores[0]
    : row.pessoas_colaboradores;
  return {
    codigo: pessoa?.codigo ?? '',
    data: extractCalendarDate(row.data),
    classificacao: row.classificacao,
    medida: row.medida,
    temAnexo: Boolean(row.anexo_storage_path),
    cancelada: false,
  };
}
