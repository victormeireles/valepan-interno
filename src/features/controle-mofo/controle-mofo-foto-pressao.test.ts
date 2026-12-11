import { afterEach, describe, expect, it, vi } from 'vitest';
import { PRESSAO_MINIATURA_MS, PressaoMiniatura } from './controle-mofo-foto-pressao';

describe('PressaoMiniatura', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('não trata um toque curto como segurar', () => {
    vi.useFakeTimers();
    const pressao = new PressaoMiniatura();
    const segurou = vi.fn();
    pressao.iniciar(0, 0, segurou);
    vi.advanceTimersByTime(PRESSAO_MINIATURA_MS - 1);
    expect(segurou).not.toHaveBeenCalled();
    expect(pressao.soltar()).toBe(false);
    expect(pressao.consumirClique()).toBe(false);
  });

  it('mostra a prévia ao segurar e não abre no clique seguinte', () => {
    vi.useFakeTimers();
    const pressao = new PressaoMiniatura();
    const segurou = vi.fn();
    pressao.iniciar(4, 8, segurou);
    vi.advanceTimersByTime(PRESSAO_MINIATURA_MS);
    expect(segurou).toHaveBeenCalledOnce();
    expect(pressao.soltar()).toBe(true);
    expect(pressao.consumirClique()).toBe(true);
  });

  it('esconde a prévia se o dedo sai da miniatura e não abre o modal', () => {
    vi.useFakeTimers();
    const pressao = new PressaoMiniatura();
    pressao.iniciar(0, 0, vi.fn());
    vi.advanceTimersByTime(PRESSAO_MINIATURA_MS);
    expect(pressao.interromper()).toBe(true);
    expect(pressao.consumirClique()).toBe(true);
  });

  it('cancela a pressão quando o dedo arrasta', () => {
    vi.useFakeTimers();
    const pressao = new PressaoMiniatura();
    pressao.iniciar(0, 0, vi.fn());
    expect(pressao.mover(20, 0)).toBe(true);
    vi.advanceTimersByTime(PRESSAO_MINIATURA_MS);
    expect(pressao.soltar()).toBe(false);
    expect(pressao.consumirClique()).toBe(true);
  });
});
