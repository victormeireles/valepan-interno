import { addCalendarDaysISO, getBrazilDateISOFromInstant } from '@/lib/utils/date-utils';
import { PontoJornadaCalendario, type HorarioTurnoDia, type PontoJornada } from './ponto-jornada';
import { PontoLimiteEntrada } from './ponto-limite-entrada';

/** Primeira e última batida guardadas, de qualquer pessoa. Fora disso não dá para afirmar ausência. */
export type CoberturaBatidas = { primeira: Date; ultima: Date };

export type EntradaAvaliacaoPonto = {
  horarios: HorarioTurnoDia[];
  batidas: string[];
  cobertura: CoberturaBatidas | null;
  asOf: Date;
  /** Dia em que a pessoa deveria trabalhar: fora férias, suspensão e falta cancelada por alguém. */
  deveTrabalhar: (data: string) => boolean;
};

export type JornadaAvaliada = {
  data: string;
  /** Início do turno, em milissegundos. */
  inicio: number;
  /** Hora em que o atraso virou falta, ex.: "09:00". */
  limite: string;
  bateu: boolean;
};

/** Diz, para hoje e ontem, se a pessoa bateu o ponto em cada turno que já passou do limite de entrada. */
export class PontoFaltaAvaliador {
  constructor(
    private readonly jornadas = new PontoJornadaCalendario(),
    private readonly limites = new PontoLimiteEntrada(),
  ) {}

  avaliar(entrada: EntradaAvaliacaoPonto): JornadaAvaliada[] {
    const hoje = getBrazilDateISOFromInstant(entrada.asOf);
    return [hoje, addCalendarDaysISO(hoje, -1)]
      .map((data) => this.jornadas.daData(entrada.horarios, data))
      .filter((jornada): jornada is PontoJornada => jornada !== null && this.avaliavel(entrada, jornada))
      .map((jornada) => ({
        data: jornada.data,
        inicio: jornada.inicio,
        limite: this.limites.relogio(jornada),
        bateu: this.bateu(entrada.batidas, jornada),
      }));
  }

  private avaliavel(entrada: EntradaAvaliacaoPonto, jornada: PontoJornada): boolean {
    const limite = this.limites.instante(jornada);
    return (
      entrada.asOf.getTime() >= limite &&
      entrada.deveTrabalhar(jornada.data) &&
      this.coberta(entrada.cobertura, jornada.inicio, limite)
    );
  }

  /** Uma batida de qualquer pessoa depois do limite prova que o relógio já enviou aquele período. */
  private coberta(cobertura: CoberturaBatidas | null, inicio: number, limite: number): boolean {
    if (!cobertura) return false;
    return cobertura.primeira.getTime() <= inicio && cobertura.ultima.getTime() >= limite;
  }

  private bateu(batidas: string[], jornada: PontoJornada): boolean {
    return batidas.some((iso) => {
      const ms = new Date(iso).getTime();
      return ms >= jornada.abertura && ms < jornada.fechamento;
    });
  }
}
