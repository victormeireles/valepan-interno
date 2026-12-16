import { describe, expect, it } from 'vitest';
import { RhidAfdParser } from './rhid-afd-parser';
import { PontoDiaOperacional } from './ponto-dia-operacional';

describe('RhidAfdParser', () => {
  it('lê marcação tipo 3 e trata o horário como Brasília', () => {
    const linha = '0000001233151220260912012345678901';
    const corpo = JSON.stringify(`${linha}\r\n`);
    const [marca] = new RhidAfdParser().parse(corpo);
    expect(marca.nsr).toBe(123);
    expect(marca.pis).toBe('12345678901');
    expect(marca.batidoEm.toISOString()).toBe('2026-12-15T12:12:00.000Z');
  });
});

describe('PontoDiaOperacional', () => {
  const dia = new PontoDiaOperacional();

  it('começa às 05:00 do mesmo dia depois do corte', () => {
    const asOf = new Date('2026-12-16T11:00:00.000Z');
    expect(dia.inicio(asOf).toISOString()).toBe('2026-12-16T08:00:00.000Z');
    expect(dia.datas(asOf)).toEqual({ inicio: '2026-12-16', fim: '2026-12-16' });
  });

  it('antes das 05:00 ainda pertence ao dia anterior', () => {
    const asOf = new Date('2026-12-16T05:30:00.000Z');
    expect(dia.inicio(asOf).toISOString()).toBe('2026-12-15T08:00:00.000Z');
    expect(dia.datas(asOf).inicio).toBe('2026-12-15');
  });
});
