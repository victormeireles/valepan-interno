import { describe, expect, it } from 'vitest';
import { ControleMofoCalendario } from './controle-mofo-calendario';

const cal = new ControleMofoCalendario();

describe('ControleMofoCalendario', () => {
  it('corta o instante no dia de Brasília', () => {
    expect(cal.dia(new Date('2026-12-02T02:30:00Z'))).toBe('2026-12-01');
    expect(cal.dia(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-02');
  });

  it('o dia útil anterior de segunda, sábado e domingo é sexta', () => {
    expect(cal.anteriorUtil('2026-12-07')).toBe('2026-12-04');
    expect(cal.anteriorUtil('2026-12-05')).toBe('2026-12-04');
    expect(cal.anteriorUtil('2026-12-06')).toBe('2026-12-04');
    expect(cal.anteriorUtil('2026-12-04')).toBe('2026-12-03');
  });

  it('sábado e domingo são fim de semana', () => {
    expect(cal.fimDeSemana('2026-12-05')).toBe(true);
    expect(cal.fimDeSemana('2026-12-06')).toBe(true);
    expect(cal.fimDeSemana('2026-12-04')).toBe(false);
    expect(cal.fimDeSemana('2026-12-07')).toBe(false);
  });

  it('a janela tem 30 dias e termina ontem', () => {
    const dias = cal.janelaEncerrada('2026-12-02');
    expect(dias).toHaveLength(30);
    expect(dias[0]).toBe('2026-11-02');
    expect(dias[29]).toBe('2026-12-01');
    expect(dias).not.toContain('2026-12-02');
  });
});
