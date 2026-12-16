import { describe, expect, it } from 'vitest';
import { PontoFaltaSugestao, type EntradaSugestaoFalta } from './ponto-falta-sugestao';
import type { HorarioTurnoDia } from './ponto-jornada';

const conta = () => true;
const motor = new PontoFaltaSugestao();

function horario(parcial: Partial<HorarioTurnoDia> & Pick<HorarioTurnoDia, 'dia' | 'fim'>): HorarioTurnoDia {
  return {
    inicio: '06:00',
    terminaDiaSeguinte: false,
    situacao: 'definido',
    ...parcial,
  };
}

function entrada(parcial: Partial<EntradaSugestaoFalta>): EntradaSugestaoFalta {
  return {
    horarios: [horario({ dia: 3, fim: '14:00' })],
    ferias: [],
    faltas: [],
    batidas: [],
    cobertura: { primeira: new Date('2026-12-14T06:00:00-03:00'), ultima: new Date('2026-12-16T17:55:00-03:00') },
    asOf: new Date('2026-12-16T18:00:00-03:00'),
    contaComoFalta: conta,
    ...parcial,
  };
}

describe('PontoFaltaSugestao', () => {
  it('sugere o dia quando o turno já terminou sem entrada', () => {
    expect(motor.escolher(entrada({}))).toEqual({ data: '2026-12-16', fim: '14:00' });
  });

  it('espera o fim do turno', () => {
    const cedo = new Date('2026-12-16T10:00:00-03:00');
    expect(motor.escolher(entrada({ asOf: cedo }))).toBeNull();
  });

  it('ignora folga, férias ou falta lançada', () => {
    expect(motor.escolher(entrada({ horarios: [horario({ dia: 3, fim: '14:00', situacao: 'nao_trabalha' })] }))).toBeNull();
    expect(motor.escolher(entrada({ ferias: ['2026-12-16'] }))).toBeNull();
    expect(motor.escolher(entrada({ faltas: ['2026-12-16'] }))).toBeNull();
    expect(motor.escolher(entrada({ contaComoFalta: () => false }))).toBeNull();
  });

  it('sugere a noite anterior depois que ela vira o dia', () => {
    const manha = new Date('2026-12-16T08:00:00-03:00');
    const escolha = motor.escolher(
      entrada({
        asOf: manha,
        horarios: [
          horario({ dia: 2, inicio: '22:00', fim: '06:00', terminaDiaSeguinte: true }),
          horario({ dia: 3, fim: '14:00' }),
        ],
      }),
    );
    expect(escolha).toEqual({ data: '2026-12-15', fim: '06:00' });
  });

  it('não sugere quem bateu dentro do turno', () => {
    expect(
      motor.escolher(entrada({ batidas: ['2026-12-16T11:00:00.000Z'] })),
    ).toBeNull();
  });

  it('prefere o turno de hoje se os dois já acabaram', () => {
    const tarde = new Date('2026-12-16T18:00:00-03:00');
    const escolha = motor.escolher(
      entrada({
        asOf: tarde,
        horarios: [
          horario({ dia: 2, inicio: '22:00', fim: '06:00', terminaDiaSeguinte: true }),
          horario({ dia: 3, fim: '14:00' }),
        ],
      }),
    );
    expect(escolha).toEqual({ data: '2026-12-16', fim: '14:00' });
  });

  it('aceita batida adiantada, antes do começo do turno', () => {
    const horarios = [horario({ dia: 3, inicio: '12:00', fim: '21:00' })];
    const asOf = new Date('2026-12-16T21:30:00-03:00');
    const cobertura = { primeira: new Date('2026-12-14T06:00:00-03:00'), ultima: asOf };
    expect(motor.escolher(entrada({ horarios, asOf, cobertura }))).not.toBeNull();
    expect(
      motor.escolher(entrada({ horarios, asOf, cobertura, batidas: ['2026-12-16T07:58:00-03:00'] })),
    ).toBeNull();
  });

  it('não sugere quando as batidas guardadas não cobrem o turno inteiro', () => {
    const asOf = new Date('2026-12-16T09:26:00-03:00');
    const horarios = [
      horario({ dia: 2, inicio: '22:00', fim: '08:00', terminaDiaSeguinte: true }),
      horario({ dia: 3, inicio: '22:00', fim: '08:00', terminaDiaSeguinte: true }),
    ];
    const primeira = new Date('2026-12-14T06:00:00-03:00');
    const ultima = new Date('2026-12-16T08:19:00-03:00');
    const caso = (cobertura: EntradaSugestaoFalta['cobertura']) =>
      motor.escolher(entrada({ asOf, horarios, cobertura }));
    expect(caso({ primeira, ultima })).toEqual({ data: '2026-12-15', fim: '08:00' });
    expect(caso({ primeira: new Date('2026-12-16T05:05:00-03:00'), ultima })).toBeNull();
    expect(caso({ primeira, ultima: new Date('2026-12-16T03:00:00-03:00') })).toBeNull();
    expect(caso(null)).toBeNull();
  });
});
