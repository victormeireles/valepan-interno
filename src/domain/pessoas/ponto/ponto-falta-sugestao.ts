import { addCalendarDaysISO, getBrazilDateISOFromInstant } from '@/lib/utils/date-utils';
import { PontoJornadaCalendario, type HorarioTurnoDia, type PontoJornada } from './ponto-jornada';

/** Primeira e última batida guardadas, de qualquer pessoa. Fora disso não dá para afirmar ausência. */
export type CoberturaBatidas = { primeira: Date; ultima: Date };

export type EntradaSugestaoFalta = {
  horarios: HorarioTurnoDia[];
  ferias: string[];
  faltas: string[];
  batidas: string[];
  cobertura: CoberturaBatidas | null;
  asOf: Date;
  contaComoFalta: (data: string) => boolean;
};

export type SugestaoEscolhida = {
  data: string;
  fim: string;
};

export type SugestaoFaltaItem = {
  codigo: string;
  nome: string;
  setorNome: string;
  data: string;
  fim: string;
};

/** Sugere falta só depois que o turno definido terminou, sem lançar sozinho. */
export class PontoFaltaSugestao {
  constructor(private readonly jornadas = new PontoJornadaCalendario()) {}

  escolher(entrada: EntradaSugestaoFalta): SugestaoEscolhida | null {
    const hoje = getBrazilDateISOFromInstant(entrada.asOf);
    const ontem = addCalendarDaysISO(hoje, -1);
    const noite = this.jornadas.daData(entrada.horarios, ontem);
    const candidatas = [
      this.jornadas.daData(entrada.horarios, hoje),
      noite && this.atravessa(noite) ? noite : null,
    ];
    const jornada = candidatas.find((item) => item !== null && this.faltou(entrada, item));
    return jornada ? { data: jornada.data, fim: jornada.fimRelogio } : null;
  }

  private faltou(entrada: EntradaSugestaoFalta, jornada: PontoJornada): boolean {
    return (
      entrada.asOf.getTime() >= jornada.fim &&
      this.cabe(entrada, jornada.data) &&
      this.coberta(entrada.cobertura, jornada) &&
      !this.bateu(entrada.batidas, jornada)
    );
  }

  private cabe(entrada: EntradaSugestaoFalta, data: string): boolean {
    return entrada.contaComoFalta(data) && !entrada.ferias.includes(data) && !entrada.faltas.includes(data);
  }

  private coberta(cobertura: CoberturaBatidas | null, jornada: PontoJornada): boolean {
    if (!cobertura) return false;
    return cobertura.primeira.getTime() <= jornada.inicio && cobertura.ultima.getTime() >= jornada.fim;
  }

  private bateu(batidas: string[], jornada: PontoJornada): boolean {
    return batidas.some((iso) => {
      const ms = new Date(iso).getTime();
      return ms >= jornada.abertura && ms < jornada.fechamento;
    });
  }

  private atravessa(jornada: PontoJornada): boolean {
    return getBrazilDateISOFromInstant(new Date(jornada.fim)) !== jornada.data;
  }
}
