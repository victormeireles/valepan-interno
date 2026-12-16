import { describe, expect, it } from 'vitest';
import { PontoTipoBatidaResolver } from './ponto-tipo-batida';
import { PessoasPontoPresencaMotor } from './ponto-presenca-motor';

const inicio = new Date('2026-12-16T08:00:00-03:00');
const asOf = new Date('2026-12-16T18:00:00-03:00');

function batida(hora: string, tipo: 'entrada' | 'saida_intervalo' | 'volta_intervalo' | 'saida') {
  return { batidoEm: new Date(`2026-12-16T${hora}:00-03:00`), tipo };
}

describe('PontoTipoBatidaResolver', () => {
  const resolver = new PontoTipoBatidaResolver();

  it('mapeia a classificação observada no RHiD', () => {
    expect(resolver.fromClassification('1')).toBe('entrada');
    expect(resolver.fromClassification('3')).toBe('saida_intervalo');
    expect(resolver.fromClassification('4')).toBe('volta_intervalo');
    expect(resolver.fromClassification('2')).toBe('saida');
    expect(resolver.fromClassification('9')).toBeNull();
  });

  it('infere a sequência quando não há classificação', () => {
    expect(resolver.fromSequencia(0)).toBe('entrada');
    expect(resolver.fromSequencia(1)).toBe('saida_intervalo');
    expect(resolver.fromSequencia(2)).toBe('volta_intervalo');
    expect(resolver.fromSequencia(3)).toBe('saida');
  });
});

describe('PessoasPontoPresencaMotor', () => {
  const motor = new PessoasPontoPresencaMotor();

  it('sem batida fica sem entrada', () => {
    expect(motor.estado([], inicio, asOf).status).toBe('sem_entrada');
  });

  it('acompanha entrada, intervalo, volta e saída', () => {
    expect(motor.estado([batida('09:00', 'entrada')], inicio, asOf).status).toBe('presente');
    expect(
      motor.estado([batida('09:00', 'entrada'), batida('12:00', 'saida_intervalo')], inicio, asOf).status,
    ).toBe('intervalo');
    expect(
      motor.estado(
        [batida('09:00', 'entrada'), batida('12:00', 'saida_intervalo'), batida('13:00', 'volta_intervalo')],
        inicio,
        asOf,
      ).status,
    ).toBe('presente');
    expect(
      motor.estado(
        [
          batida('09:00', 'entrada'),
          batida('12:00', 'saida_intervalo'),
          batida('13:00', 'volta_intervalo'),
          batida('18:00', 'saida'),
        ],
        inicio,
        asOf,
      ).status,
    ).toBe('saiu');
  });
});
