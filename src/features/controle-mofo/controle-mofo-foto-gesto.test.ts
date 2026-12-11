import { describe, expect, it } from 'vitest';
import { GestoZoomFoto } from './controle-mofo-foto-gesto';

const QUADRO = { width: 200, height: 200 };

describe('GestoZoomFoto', () => {
  it('ignora arraste no tamanho original', () => {
    const gesto = new GestoZoomFoto();
    expect(gesto.iniciarArraste(0, 0, { zoom: 1, x: 0, y: 0 })).toBe(false);
  });

  it('desloca a foto já ampliada', () => {
    const gesto = new GestoZoomFoto();
    const estado = { zoom: 2, x: 0, y: 0 };
    expect(gesto.iniciarArraste(0, 0, estado)).toBe(true);
    expect(gesto.moverArraste(30, -10, estado, QUADRO)).toEqual({ zoom: 2, x: 30, y: -10 });
  });

  it('aproxima pela distância entre dois dedos', () => {
    const gesto = new GestoZoomFoto();
    const estado = { zoom: 1, x: 0, y: 0 };
    gesto.iniciarToques([{ x: 0, y: 0 }, { x: 0, y: 100 }], estado);
    expect(
      gesto.moverToques([{ x: 0, y: 0 }, { x: 0, y: 200 }], estado, QUADRO),
    ).toEqual({ zoom: 2, x: 0, y: 0 });
  });
});
