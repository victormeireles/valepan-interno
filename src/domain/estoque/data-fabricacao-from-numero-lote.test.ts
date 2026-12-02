import { describe, expect, it } from 'vitest';
import { dataFabricacaoFromNumeroLote } from './data-fabricacao-from-numero-lote';

describe('dataFabricacaoFromNumeroLote', () => {
  it('usa o ano da saída quando o dia não é futuro', () => {
    expect(dataFabricacaoFromNumeroLote(159, '2026-06-08')).toBe('2026-06-08');
    expect(dataFabricacaoFromNumeroLote(1, '2026-01-01')).toBe('2026-01-01');
  });

  it('volta um ano quando o número é posterior ao dia da saída', () => {
    expect(dataFabricacaoFromNumeroLote(360, '2027-01-10')).toBe('2026-12-26');
    expect(dataFabricacaoFromNumeroLote(159, '2026-06-01')).toBe('2025-06-08');
  });

  it('aceita 366 só em ano bissexto', () => {
    expect(dataFabricacaoFromNumeroLote(366, '2024-12-31')).toBe('2024-12-31');
    expect(dataFabricacaoFromNumeroLote(366, '2025-01-05')).toBe('2024-12-31');
    expect(() => dataFabricacaoFromNumeroLote(366, '2026-01-05')).toThrow(
      'Número de lote inválido',
    );
  });

  it('recusa número fora de 1 a 366 e data de referência inválida', () => {
    expect(() => dataFabricacaoFromNumeroLote(0, '2026-06-08')).toThrow(
      'Número de lote inválido',
    );
    expect(() => dataFabricacaoFromNumeroLote(367, '2026-06-08')).toThrow(
      'Número de lote inválido',
    );
    expect(() => dataFabricacaoFromNumeroLote(1.5, '2026-06-08')).toThrow(
      'Número de lote inválido',
    );
    expect(() => dataFabricacaoFromNumeroLote(159, '08/06/2026')).toThrow(
      'Número de lote inválido',
    );
  });
});
