import type { PontoJornada } from './ponto-jornada';

const DUAS_HORAS_MS = 2 * 60 * 60 * 1000;

const RELOGIO = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Até aqui é atraso. Depois, sem nenhuma batida, é falta. */
export class PontoLimiteEntrada {
  instante(jornada: Pick<PontoJornada, 'inicio' | 'fim'>): number {
    return Math.min(jornada.inicio + DUAS_HORAS_MS, jornada.fim);
  }

  relogio(jornada: Pick<PontoJornada, 'inicio' | 'fim'>): string {
    return RELOGIO.format(new Date(this.instante(jornada)));
  }
}
