import { PontoJornadaCalendario, type HorarioTurnoDia, type PontoJornada } from './ponto-jornada';
import { PontoLimiteEntrada } from './ponto-limite-entrada';
import type { PontoPresencaStatus } from './ponto-presenca-motor';

export type PresencaSituacao =
  | 'atrasado'
  | 'nao_veio'
  | 'presente'
  | 'intervalo'
  | 'saiu'
  | 'a_iniciar'
  | 'ferias'
  | 'suspenso'
  | 'falta';

export type PresencaSituacaoEntrada = {
  status: PontoPresencaStatus;
  horarios: HorarioTurnoDia[];
  faltas: string[];
  suspensoes: string[];
  emFerias: (data: string) => boolean;
  /** Instante da última sincronização: depois dele não se sabe quem bateu. */
  referencia: Date;
};

export type PresencaSituacaoResultado = {
  situacao: PresencaSituacao;
  turnoInicio: string | null;
  turnoFim: string | null;
  /** Deveria estar trabalhando agora. */
  esperado: boolean;
  /** Minutos desde o começo do turno, só para quem está atrasado. */
  minutosAtraso: number | null;
  /** Ainda consta no setor bem depois do fim do turno: hora extra ou saída não batida. */
  conferirSaida: boolean;
};

const MINUTO_MS = 60_000;
const TOLERANCIA_ENTRADA_MS = 10 * MINUTO_MS;
const FOLGA_SAIDA_MS = 60 * MINUTO_MS;

/** Separa ausência de verdade de quem está de férias ou ainda não começou o turno. */
export class PresencaSituacaoClassificador {
  constructor(
    private readonly jornadas = new PontoJornadaCalendario(),
    private readonly limites = new PontoLimiteEntrada(),
  ) {}

  classificar(entrada: PresencaSituacaoEntrada): PresencaSituacaoResultado {
    const agora = entrada.referencia.getTime();
    const jornada = this.jornadas.noInstante(entrada.horarios, entrada.referencia);
    const situacao = this.situacao(entrada, jornada, agora);
    const emTurno = jornada !== null && agora >= jornada.inicio && agora < jornada.fim;
    const noSetor = situacao === 'presente' || situacao === 'intervalo';
    return {
      situacao,
      turnoInicio: jornada?.inicioRelogio ?? null,
      turnoFim: jornada?.fimRelogio ?? null,
      esperado: emTurno && (noSetor || situacao === 'saiu' || situacao === 'atrasado'),
      minutosAtraso:
        jornada && situacao === 'atrasado' ? Math.floor((agora - jornada.inicio) / MINUTO_MS) : null,
      conferirSaida: noSetor && jornada !== null && agora >= jornada.fim + FOLGA_SAIDA_MS,
    };
  }

  private situacao(entrada: PresencaSituacaoEntrada, jornada: PontoJornada | null, agora: number): PresencaSituacao {
    if (entrada.status !== 'sem_entrada') return entrada.status;
    if (!jornada) return 'a_iniciar';
    if (entrada.emFerias(jornada.data)) return 'ferias';
    if (entrada.suspensoes.includes(jornada.data)) return 'suspenso';
    if (entrada.faltas.includes(jornada.data)) return 'falta';
    if (agora < jornada.inicio + TOLERANCIA_ENTRADA_MS) return 'a_iniciar';
    return agora < this.limites.instante(jornada) ? 'atrasado' : 'nao_veio';
  }
}
