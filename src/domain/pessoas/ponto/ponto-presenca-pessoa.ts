import { PontoDiaOperacional } from './ponto-dia-operacional';
import { PontoJornadaCalendario, type HorarioTurnoDia } from './ponto-jornada';
import {
  PessoasPontoPresencaMotor,
  type PontoBatidaEstadoInput,
  type PontoPresencaStatus,
} from './ponto-presenca-motor';

/** Presença de uma pessoa na jornada em curso, conforme o turno dela. */
export class PontoPresencaPessoa {
  constructor(
    private readonly jornadas = new PontoJornadaCalendario(),
    private readonly motor = new PessoasPontoPresencaMotor(),
    private readonly dia = new PontoDiaOperacional(),
  ) {}

  /** Sem jornada em curso (fim de semana, sem turno) e sem batida, a pessoa não entra na presença. */
  estado(
    batidas: PontoBatidaEstadoInput[],
    horarios: HorarioTurnoDia[],
    asOf: Date,
  ): { status: PontoPresencaStatus; desde: Date | null } | null {
    const jornada = this.jornadas.noInstante(horarios, asOf);
    const inicio = jornada ? new Date(jornada.abertura) : this.dia.inicio(asOf);
    const estado = this.motor.estado(batidas, inicio, asOf);
    if (!jornada && estado.status === 'sem_entrada') return null;
    return estado;
  }
}
