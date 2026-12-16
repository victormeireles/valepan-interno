'use server';

import { PontoPresencaPorEtapa, type PresencaEtapaResumo } from '@/domain/pessoas/ponto/ponto-presenca-por-etapa';
import { PresencaAtualidade } from '@/domain/pessoas/ponto/presenca-atualidade';
import { PresencaExibicao } from '@/features/pessoas/components/presenca/presenca-exibicao';
import { requireInternoQualquerModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { PessoasPresencaConsulta } from '@/lib/services/pessoas-presenca-consulta';

const MODULOS = [
  'interno_painel',
  'interno_fermentacao',
  'interno_forno',
  'interno_embalagem',
  'interno_pessoas',
] as const;

/** Só totais por etapa: nomes não saem para os painéis. Vazio antes da primeira sincronização. */
export async function lerPresencaPaineis(): Promise<PresencaEtapaResumo[]> {
  await requireInternoQualquerModulo(MODULOS, 'ler');
  const { pessoas, sincronizadoEm, agora } = await new PessoasPresencaConsulta(
    supabaseClientFactory.createServiceRoleClient(),
  ).ler();
  if (!sincronizadoEm) return [];
  const velho = new PresencaAtualidade().atrasada(sincronizadoEm, agora);
  return new PontoPresencaPorEtapa().resumir(
    pessoas,
    velho ? new PresencaExibicao().momento(sincronizadoEm, agora) : null,
  );
}
