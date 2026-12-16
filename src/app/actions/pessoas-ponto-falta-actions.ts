'use server';

import { lancarFalta } from '@/app/actions/pessoas-faltas-actions';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import type { SugestaoFaltaItem } from '@/domain/pessoas/ponto/ponto-falta-sugestao';
import { PessoasPontoFaltaSugestoes } from '@/lib/services/pessoas-ponto-falta-sugestoes';

const JUSTIFICATIVA = 'Sem entrada no ponto.';

export async function listarSugestoesFaltaPonto(): Promise<SugestaoFaltaItem[]> {
  await requireInternoModulo('interno_pessoas', 'ler');
  const client = supabaseClientFactory.createServiceRoleClient();
  return new PessoasPontoFaltaSugestoes(client).listar();
}

export async function confirmarSugestaoFaltaPonto(
  codigo: string,
  data: string,
): Promise<{ ok: boolean; mensagem: string }> {
  await requireInternoModulo('interno_pessoas', 'editar');
  const client = supabaseClientFactory.createServiceRoleClient();
  const atuais = await new PessoasPontoFaltaSugestoes(client).listar();
  const achou = atuais.some((item) => item.codigo === codigo && item.data === data);
  if (!achou) return { ok: false, mensagem: 'Essa sugestão não vale mais. Atualize a lista.' };
  const gravou = await lancarFalta({
    codigo,
    datas: [data],
    classificacao: 'pendente',
    justificativa: JUSTIFICATIVA,
  });
  return { ok: gravou.ok, mensagem: gravou.mensagem };
}
