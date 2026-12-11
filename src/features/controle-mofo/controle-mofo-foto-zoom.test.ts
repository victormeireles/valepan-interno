import { describe, expect, it } from 'vitest';
import {
  aplicarZoom,
  fatorPinch,
  fatorRoda,
  limitarPan,
  passoDaTecla,
  percentualZoom,
  zoomPorPasso,
} from './controle-mofo-foto-zoom';

const QUADRO = { width: 200, height: 100 };

describe('zoom da foto', () => {
  it('sobe e desce pelos degraus, sem passar dos limites', () => {
    expect(zoomPorPasso(1, 1)).toBe(1.5);
    expect(zoomPorPasso(1.5, 1)).toBe(2);
    expect(zoomPorPasso(2, 1)).toBe(3);
    expect(zoomPorPasso(3, 1)).toBe(4);
    expect(zoomPorPasso(4, 1)).toBe(4);
    expect(zoomPorPasso(2.5, -1)).toBe(2);
    expect(zoomPorPasso(1.2, -1)).toBe(1);
  });

  it('aproxima com a roda para cima e afasta para baixo', () => {
    expect(fatorRoda(-10)).toBeGreaterThan(1);
    expect(fatorRoda(10)).toBeLessThan(1);
    expect(fatorRoda(0)).toBe(1);
  });

  it('calcula o fator do pinça e o texto percentual', () => {
    expect(fatorPinch(100, 200)).toBe(2);
    expect(fatorPinch(0, 40)).toBe(1);
    expect(percentualZoom(1.5)).toBe('150%');
  });

  it('zera o deslocamento no tamanho original e limita o arraste', () => {
    expect(limitarPan({ x: 80, y: 40 }, 1, QUADRO)).toEqual({ x: 0, y: 0 });
    expect(limitarPan({ x: 500, y: -80 }, 2, QUADRO)).toEqual({ x: 100, y: -50 });
    expect(aplicarZoom({ zoom: 2, x: 40, y: 10 }, 1, QUADRO)).toEqual({ zoom: 1, x: 0, y: 0 });
  });

  it('lê os atalhos de zoom', () => {
    expect(passoDaTecla('+')).toBe(1);
    expect(passoDaTecla('-')).toBe(-1);
    expect(passoDaTecla('0')).toBe(0);
    expect(passoDaTecla('ArrowLeft')).toBeNull();
  });
});
