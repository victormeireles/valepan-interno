import { describe, expect, it } from 'vitest';

import { buildHourlyTrocaMap } from './hourly-distinct-products';

function naHora(hour: number, produtoId: string, quantity = 1) {
  const utcHour = String(hour + 3).padStart(2, '0');
  return { quantity, timestamp: `2026-06-18T${utcHour}:10:00Z`, produtoId };
}

describe('buildHourlyTrocaMap', () => {
  it('conta só o produto que entrou em relação à hora anterior com produção', () => {
    const map = buildHourlyTrocaMap([
      naHora(4, 'A'),
      naHora(5, 'B'),
      naHora(5, 'C'),
      naHora(6, 'C'),
      naHora(6, 'D'),
      naHora(7, 'C'),
      naHora(7, 'D'),
    ]);

    expect(map.get(4)).toBe(1);
    expect(map.get(5)).toBe(2);
    expect(map.get(6)).toBe(1);
    expect(map.get(7)).toBe(0);
  });

  it('não conta setup quando o mesmo produto volta depois de uma hora vazia', () => {
    const map = buildHourlyTrocaMap([naHora(4, 'A'), naHora(6, 'A')]);

    expect(map.get(4)).toBe(1);
    expect(map.get(6)).toBe(0);
  });

  it('conta de novo o produto que saiu e voltou depois de outro', () => {
    const map = buildHourlyTrocaMap([naHora(4, 'A'), naHora(5, 'B'), naHora(6, 'A')]);

    expect(map.get(6)).toBe(1);
  });

  it('conta cada produto uma vez na mesma hora', () => {
    const map = buildHourlyTrocaMap([naHora(4, 'A', 4), naHora(4, 'A', 2), naHora(4, 'B')]);

    expect(map.get(4)).toBe(2);
  });

  it('ignora quantidade zero, produto ausente e horário inválido', () => {
    const map = buildHourlyTrocaMap([
      { quantity: 0, timestamp: '2026-06-18T14:30:00Z', produtoId: 'A' },
      { quantity: 5, timestamp: '2026-06-18T14:30:00Z' },
      { quantity: 5, timestamp: undefined, produtoId: 'B' },
    ]);

    expect(map.size).toBe(0);
  });
});
