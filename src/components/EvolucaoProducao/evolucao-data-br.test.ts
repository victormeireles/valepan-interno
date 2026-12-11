import { describe, expect, it } from 'vitest';
import { aplicarMascaraData, brParaIso, isoParaBr } from './evolucao-data-br';

describe('data brasileira da evolução', () => {
  it('formata e lê dd/mm/aaaa', () => {
    expect(isoParaBr('2026-12-01')).toBe('01/12/2026');
    expect(aplicarMascaraData('01122026')).toBe('01/12/2026');
    expect(brParaIso('01/12/2026')).toBe('2026-12-01');
  });

  it('aceita colar a data ISO e recusa dia inexistente', () => {
    expect(aplicarMascaraData('2026-12-01')).toBe('01/12/2026');
    expect(brParaIso('31/02/2026')).toBeNull();
    expect(brParaIso('')).toBeNull();
  });
});
