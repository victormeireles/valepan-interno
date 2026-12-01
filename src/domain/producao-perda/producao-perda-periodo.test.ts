import { describe, expect, it } from 'vitest';
import { isoMaisDias, periodoBuscavel, periodoPadrao } from './producao-perda-periodo';

describe('periodo de perda', () => {
  it('padrão é hoje e os 6 dias anteriores', () => {
    expect(periodoPadrao('2026-12-01')).toEqual({
      inicio: '2026-11-25',
      fim: '2026-12-01',
    });
  });

  it('atravessa o mês', () => {
    expect(isoMaisDias('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('busca só com início anterior ou igual ao fim', () => {
    expect(periodoBuscavel('2026-11-25', '2026-12-01')).toBe(true);
    expect(periodoBuscavel('2026-12-01', '2026-12-01')).toBe(true);
    expect(periodoBuscavel('2026-12-02', '2026-12-01')).toBe(false);
    expect(periodoBuscavel('01/12/2026', '2026-12-01')).toBe(false);
    expect(periodoBuscavel('2026-12-01', '01/12/2026')).toBe(false);
    expect(periodoBuscavel('2026-02-30', '2026-03-01')).toBe(false);
  });
});
