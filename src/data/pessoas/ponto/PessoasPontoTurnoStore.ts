import type { SupabaseClient } from '@supabase/supabase-js';
import type { HorarioTurnoDia } from '@/domain/pessoas/ponto/ponto-jornada';

export type TurnoColaborador = {
  setorId: string | null;
  setorNome: string;
  horarios: HorarioTurnoDia[];
};

/** Setor e horário semanal da alocação aberta de cada colaborador. */
export class PessoasPontoTurnoStore {
  constructor(private readonly client: SupabaseClient) {}

  async porColaborador(): Promise<Map<string, TurnoColaborador>> {
    const [alocacoes, horarios] = await Promise.all([this.alocacoes(), this.horarios()]);
    return new Map(
      alocacoes.map((row) => {
        const setor = Array.isArray(row.pessoas_setores) ? row.pessoas_setores[0] : row.pessoas_setores;
        return [
          row.colaborador_id,
          {
            setorId: setor?.id ?? null,
            setorNome: setor?.nome ?? 'Sem setor',
            horarios: (row.turno_id && horarios.get(row.turno_id)) || [],
          },
        ];
      }),
    );
  }

  private async alocacoes(): Promise<AlocacaoDb[]> {
    const { data, error } = await this.client
      .from('pessoas_alocacoes' as never)
      .select('colaborador_id, turno_id, pessoas_setores(id, nome)')
      .is('fim', null);
    if (error) throw new Error(error.message);
    return (data ?? []) as AlocacaoDb[];
  }

  private async horarios(): Promise<Map<string, HorarioTurnoDia[]>> {
    const { data, error } = await this.client
      .from('pessoas_turno_dias' as never)
      .select('turno_id, dia, inicio, fim, termina_dia_seguinte, situacao');
    if (error) throw new Error(error.message);
    const mapa = new Map<string, HorarioTurnoDia[]>();
    for (const row of (data ?? []) as TurnoDiaDb[]) {
      if (!row.inicio || !row.fim) continue;
      const lista = mapa.get(row.turno_id) ?? [];
      lista.push({
        dia: row.dia,
        inicio: row.inicio,
        fim: row.fim,
        terminaDiaSeguinte: row.termina_dia_seguinte,
        situacao: row.situacao,
      });
      mapa.set(row.turno_id, lista);
    }
    return mapa;
  }
}

type SetorDb = { id: string; nome: string };

type AlocacaoDb = {
  colaborador_id: string;
  turno_id: string | null;
  pessoas_setores: SetorDb | SetorDb[] | null;
};

type TurnoDiaDb = {
  turno_id: string;
  dia: number;
  inicio: string | null;
  fim: string | null;
  termina_dia_seguinte: boolean;
  situacao: string;
};
