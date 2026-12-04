import { describe, expect, it } from 'vitest';
import { lerDataBr, mascararDataBr } from './controle-mofo-data';

describe('data brasileira do controle de mofo', () => {
  it('mascara os dígitos em dia, mês e ano', () => {
    expect(mascararDataBr('0412')).toBe('04/12');
    expect(mascararDataBr('04/12/2026')).toBe('04/12/2026');
  });

  it('lê uma data existente e recusa calendário impossível', () => {
    expect(lerDataBr('04/12/2026')).toBe('2026-12-04');
    expect(lerDataBr('31/02/2026')).toBeNull();
    expect(lerDataBr('4/12/2026')).toBeNull();
  });
});
