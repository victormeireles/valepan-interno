import { describe, expect, it } from 'vitest';
import { mesmaDataFabricacaoSaida } from './saida-lote-busca';

describe('mesmaDataFabricacaoSaida', () => {
  it('casa saída legada só com busca sem data', () => {
    expect(mesmaDataFabricacaoSaida(null, null)).toBe(true);
    expect(mesmaDataFabricacaoSaida(null, '2026-06-08')).toBe(false);
  });

  it('casa o lote só com a mesma data', () => {
    expect(mesmaDataFabricacaoSaida('2026-06-08', '2026-06-08')).toBe(true);
    expect(mesmaDataFabricacaoSaida('2026-06-08', null)).toBe(false);
    expect(mesmaDataFabricacaoSaida('2026-06-08', '2026-06-10')).toBe(false);
  });
});
