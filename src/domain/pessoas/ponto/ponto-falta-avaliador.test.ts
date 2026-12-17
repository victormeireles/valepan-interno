import { describe, expect, it } from 'vitest';
import { PontoFaltaAvaliador, type EntradaAvaliacaoPonto } from './ponto-falta-avaliador';
import type { HorarioTurnoDia } from './ponto-jornada';

const avaliador = new PontoFaltaAvaliador();

function horario(dia: number, inicio: string, fim: string): HorarioTurnoDia {
  return { dia, inicio, fim, terminaDiaSeguinte: fim <= inicio, situacao: 'definido' };
}

function avaliar(hora: string, parcial: Partial<EntradaAvaliacaoPonto> = {}) {
  const asOf = new Date(`2026-12-16T${hora}:00-03:00`);
  return avaliador.avaliar({
    horarios: [horario(3, '07:00', '16:00')],
    batidas: [],
    cobertura: { primeira: new Date('2026-12-14T06:00:00-03:00'), ultima: asOf },
    asOf,
    deveTrabalhar: () => true,
    ...parcial,
  });
}

describe('PontoFaltaAvaliador', () => {
  it('só avalia depois de duas horas de turno', () => {
    expect(avaliar('08:59')).toEqual([]);
    expect(avaliar('09:00')).toMatchObject([{ data: '2026-12-16', limite: '09:00', bateu: false }]);
  });

  it('reconhece quem bateu, mesmo adiantado ou depois do limite', () => {
    expect(avaliar('12:00', { batidas: ['2026-12-16T06:40:00-03:00'] })[0]?.bateu).toBe(true);
    expect(avaliar('12:00', { batidas: ['2026-12-16T10:30:00-03:00'] })[0]?.bateu).toBe(true);
  });

  it('a noite que começou ontem vale para ontem', () => {
    const horarios = [horario(2, '22:00', '06:00')];
    expect(avaliar('00:30', { horarios })).toMatchObject([{ data: '2026-12-15', limite: '00:00' }]);
  });

  it('recupera o dia anterior se a sincronização ficou parada', () => {
    const horarios = [horario(2, '07:00', '16:00')];
    expect(avaliar('08:00', { horarios })).toMatchObject([{ data: '2026-12-15' }]);
  });

  it('não afirma ausência sem batidas que cubram o limite', () => {
    const primeira = new Date('2026-12-14T06:00:00-03:00');
    const antes = new Date('2026-12-16T08:50:00-03:00');
    expect(avaliar('12:00', { cobertura: { primeira, ultima: antes } })).toEqual([]);
    expect(avaliar('12:00', { cobertura: { primeira: antes, ultima: antes } })).toEqual([]);
    expect(avaliar('12:00', { cobertura: null })).toEqual([]);
  });

  it('ignora férias, suspensão e folga', () => {
    expect(avaliar('12:00', { deveTrabalhar: () => false })).toEqual([]);
    expect(avaliar('12:00', { horarios: [horario(4, '07:00', '16:00')] })).toEqual([]);
  });
});
