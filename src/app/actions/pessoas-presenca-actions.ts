'use server';

import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { PessoasPresencaConsulta, type PresencaResumo } from '@/lib/services/pessoas-presenca-consulta';

export async function lerPresenca(): Promise<PresencaResumo> {
  await requireInternoModulo('interno_pessoas', 'ler');
  return new PessoasPresencaConsulta(supabaseClientFactory.createServiceRoleClient()).ler();
}
