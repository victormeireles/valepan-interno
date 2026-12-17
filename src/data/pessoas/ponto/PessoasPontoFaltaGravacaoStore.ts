import type { SupabaseClient } from '@supabase/supabase-js';

export type FaltaPontoNova = { colaboradorId: string; data: string; limite: string };

const REGISTRO_DUPLICADO = '23505';
const TEXTO_PONTO = 'Sem entrada no ponto até';

/** Grava e desfaz as faltas criadas pelo ponto, sem tocar nas que alguém já tratou. */
export class PessoasPontoFaltaGravacaoStore {
  constructor(private readonly client: SupabaseClient) {}

  async lancar(faltas: FaltaPontoNova[]): Promise<number> {
    if (faltas.length === 0) return 0;
    const postos = await this.postos(faltas.map((falta) => falta.colaboradorId));
    let gravadas = 0;
    for (const falta of faltas) {
      const { error } = await this.client.from('pessoas_faltas' as never).insert({
        colaborador_id: falta.colaboradorId,
        data: falta.data,
        classificacao: 'pendente',
        justificativa: `${TEXTO_PONTO} ${falta.limite}.`,
        origem: 'ponto',
        setor_id: postos.get(falta.colaboradorId)?.setor_id ?? null,
        turno_id: postos.get(falta.colaboradorId)?.turno_id ?? null,
      } as never);
      if (error && error.code !== REGISTRO_DUPLICADO) throw new Error(error.message);
      if (!error) gravadas += 1;
    }
    return gravadas;
  }

  /** A pessoa bateu depois do limite: a falta automática cai se ninguém mexeu nela. */
  async cancelarPorEntrada(colaboradorId: string, data: string): Promise<number> {
    const { data: canceladas, error } = await this.client
      .from('pessoas_faltas' as never)
      .update({
        cancelada_em: new Date().toISOString(),
        motivo_cancelamento: 'Entrada registrada no ponto depois do limite.',
      } as never)
      .eq('colaborador_id', colaboradorId)
      .eq('data', data)
      .eq('origem', 'ponto')
      .eq('classificacao', 'pendente')
      .like('justificativa', `${TEXTO_PONTO}%`)
      .is('anexo_storage_path', null)
      .is('cancelada_em', null)
      .select('id');
    if (error) throw new Error(error.message);
    return (canceladas ?? []).length;
  }

  private async postos(ids: string[]): Promise<Map<string, PostoDb>> {
    const { data, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .select('id, setor_id, turno_id')
      .in('id', ids);
    if (error) throw new Error(error.message);
    return new Map(((data ?? []) as PostoDb[]).map((row) => [row.id, row]));
  }
}

type PostoDb = { id: string; setor_id: string | null; turno_id: string | null };
