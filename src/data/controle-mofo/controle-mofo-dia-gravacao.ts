import type { SupabaseClient } from '@supabase/supabase-js';

const DIAS = 'controle_mofo_dias';

export async function gravarContextoDia(
  db: SupabaseClient,
  entrada: { data: string; contexto: string | null; usuarioId: string },
): Promise<void> {
  const contexto = entrada.contexto?.trim() ?? '';
  if (!contexto) {
    const { error } = await db.from(DIAS).delete().eq('data', entrada.data);
    if (error) throw new Error(`Erro ao limpar o dia: ${error.message}`);
    return;
  }
  const { error } = await db.from(DIAS).upsert(
    {
      data: entrada.data,
      contexto,
      atualizado_em: new Date().toISOString(),
      atualizado_por: entrada.usuarioId,
    },
    { onConflict: 'data' },
  );
  if (error) throw new Error(`Erro ao salvar o dia: ${error.message}`);
}
