import {
  addCalendarDaysISO,
  brazilClockUtcMs,
  getBrazilDateISOFromInstant,
  toClockHHmm,
} from '@/lib/utils/date-utils';

export type HorarioTurnoDia = {
  dia: number;
  inicio: string;
  fim: string;
  terminaDiaSeguinte: boolean;
  situacao: string;
};

/** Uma ocorrência do turno. Batidas entre abertura e fechamento pertencem a ela. */
export type PontoJornada = {
  data: string;
  inicio: number;
  fim: number;
  inicioRelogio: string;
  fimRelogio: string;
  abertura: number;
  fechamento: number;
};

type Turno = Omit<PontoJornada, 'abertura' | 'fechamento'>;

const FOLGA_MAXIMA_MS = 8 * 60 * 60 * 1000;
/** Dias olhados para cada lado, para achar o turno vizinho mesmo com fim de semana no meio. */
const VIZINHANCA_DIAS = 3;

/**
 * Transforma o horário semanal em jornadas com data.
 * A fronteira entre duas jornadas fica no meio do descanso, até 8h antes ou depois do turno.
 */
export class PontoJornadaCalendario {
  daData(horarios: HorarioTurnoDia[], data: string): PontoJornada | null {
    return this.proximas(horarios, data).find((jornada) => jornada.data === data) ?? null;
  }

  noInstante(horarios: HorarioTurnoDia[], instante: Date): PontoJornada | null {
    const ms = instante.getTime();
    return (
      this.proximas(horarios, getBrazilDateISOFromInstant(instante)).find(
        (jornada) => ms >= jornada.abertura && ms < jornada.fechamento,
      ) ?? null
    );
  }

  private proximas(horarios: HorarioTurnoDia[], data: string): PontoJornada[] {
    const turnos: Turno[] = [];
    for (let delta = -VIZINHANCA_DIAS; delta <= VIZINHANCA_DIAS; delta += 1) {
      const turno = this.turno(horarios, addCalendarDaysISO(data, delta));
      if (turno) turnos.push(turno);
    }
    return turnos.map((turno, indice) => ({
      ...turno,
      abertura: this.abertura(turnos[indice - 1], turno),
      fechamento: this.fechamento(turno, turnos[indice + 1]),
    }));
  }

  private abertura(anterior: Turno | undefined, turno: Turno): number {
    const limite = turno.inicio - FOLGA_MAXIMA_MS;
    return anterior ? Math.max(limite, this.meio(anterior, turno)) : limite;
  }

  private fechamento(turno: Turno, proximo: Turno | undefined): number {
    const limite = turno.fim + FOLGA_MAXIMA_MS;
    return proximo ? Math.min(limite, this.meio(turno, proximo)) : limite;
  }

  private meio(anterior: Turno, proximo: Turno): number {
    return (anterior.fim + proximo.inicio) / 2;
  }

  private turno(horarios: HorarioTurnoDia[], data: string): Turno | null {
    const dia = new Date(`${data}T00:00:00Z`).getUTCDay();
    const horario = horarios.find((item) => item.dia === dia && item.situacao === 'definido');
    const inicioRelogio = horario ? toClockHHmm(horario.inicio) : null;
    const fimRelogio = horario ? toClockHHmm(horario.fim) : null;
    if (!horario || !inicioRelogio || !fimRelogio) return null;
    const viraODia = horario.terminaDiaSeguinte || fimRelogio <= inicioRelogio;
    return {
      data,
      inicio: brazilClockUtcMs(data, inicioRelogio),
      fim: brazilClockUtcMs(viraODia ? addCalendarDaysISO(data, 1) : data, fimRelogio),
      inicioRelogio,
      fimRelogio,
    };
  }
}
