import { describe, expect, it } from 'vitest';
import { CalendarioDiaUtil } from './calendario-dia-util';

describe('CalendarioDiaUtil', () => {
  const calendario = new CalendarioDiaUtil();

  it('trata sábado como dia útil até novembro de 2026', () => {
    expect(calendario.ehUtil('2026-11-07')).toBe(true);
    expect(calendario.contaComoFalta('2026-11-07')).toBe(true);
    expect(calendario.proximoUtil('2026-11-06')).toBe('2026-11-07');
  });

  it('desconsidera sábado a partir de dezembro de 2026 e pula para segunda', () => {
    expect(calendario.ehUtil('2026-12-05')).toBe(false);
    expect(calendario.contaComoFalta('2026-12-05')).toBe(false);
    expect(calendario.ehUtil('2026-12-06')).toBe(false);
    expect(calendario.proximoUtil('2026-12-04')).toBe('2026-12-07');
  });
});
