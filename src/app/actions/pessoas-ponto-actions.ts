'use server';

import type { PontoPresencaStatus } from '@/domain/pessoas/ponto/ponto-presenca-motor';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';

export async function obterPontoColaborador(codigo: string): Promise<PontoFicha | null> {
  await requireInternoModulo('interno_pessoas', 'ler');
  const client = supabaseClientFactory.createServiceRoleClient();
  const colaborador = await client
    .from('pessoas_colaboradores' as never)
    .select('id, rhid_person_id')
    .eq('codigo', codigo)
    .maybeSingle();
  if (colaborador.error) throw new Error(colaborador.error.message);
  const row = colaborador.data as { id: string; rhid_person_id: number | null } | null;
  if (!row?.rhid_person_id) return null;
  const [presenca, batidas] = await Promise.all([
    client
      .from('pessoas_ponto_presenca_atual' as never)
      .select('status, desde')
      .eq('colaborador_id', row.id)
      .maybeSingle(),
    client
      .from('pessoas_ponto_batidas' as never)
      .select('batido_em, tipo')
      .eq('colaborador_id', row.id)
      .order('batido_em', { ascending: false })
      .limit(6),
  ]);
  if (presenca.error) throw new Error(presenca.error.message);
  if (batidas.error) throw new Error(batidas.error.message);
  const atual = presenca.data as { status: PontoPresencaStatus; desde: string | null } | null;
  return {
    rhidPersonId: row.rhid_person_id,
    status: atual?.status ?? null,
    desde: atual?.desde ?? null,
    batidas: ((batidas.data ?? []) as { batido_em: string; tipo: string }[]).map((batida) => ({
      batidoEm: batida.batido_em,
      tipo: batida.tipo,
    })),
  };
}

export type PontoFicha = {
  rhidPersonId: number;
  status: PontoPresencaStatus | null;
  desde: string | null;
  batidas: { batidoEm: string; tipo: string }[];
};
