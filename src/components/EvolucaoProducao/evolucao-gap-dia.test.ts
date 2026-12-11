import { describe, expect, it } from 'vitest';
import { leituraGapDia, textoGapDia } from './evolucao-gap-dia';

const FECHADO = {
  pedido: { lt: 100, cx: 20, un: 1000 },
  boleado: { lt: 80, cx: 16, un: 800 },
  ordens: 1,
  abertas: 0,
};

describe('leituraGapDia', () => {
  it('mostra o pedido e o que não foi produzido', () => {
    const leitura = leituraGapDia(FECHADO, 'lt', false);
    expect(leitura).toEqual({ tipo: 'fechado', pedido: '100 LT', pct: '20%', falta: '20 LT' });
    expect(textoGapDia(leitura)).toBe('100 LT pedidos, não produzida 20%, falta 20 LT');
  });

  it('usa o complemento do percentual realizado', () => {
    const leitura = leituraGapDia(
      { ...FECHADO, pedido: { lt: 1000, cx: 0, un: 0 }, boleado: { lt: 979, cx: 0, un: 0 } },
      'lt',
      false,
    );
    expect(leitura).toEqual({ tipo: 'fechado', pedido: '1.000 LT', pct: '2,1%', falta: '21 LT' });
  });

  it('não inventa falta quando o boleado cobre o pedido', () => {
    const leitura = leituraGapDia(
      { ...FECHADO, boleado: { lt: 110, cx: 22, un: 1100 } },
      'lt',
      false,
    );
    expect(leitura).toEqual({ tipo: 'fechado', pedido: '100 LT', pct: '0%', falta: null });
  });

  it('marca o dia ainda aberto sem inventar falta', () => {
    const leitura = leituraGapDia({ ...FECHADO, abertas: 2 }, 'lt', false);
    expect(leitura).toEqual({ tipo: 'aberto' });
    expect(textoGapDia(leitura)).toBe('ordens em aberto');
  });

  it('omite dia futuro e dia sem ordem', () => {
    expect(leituraGapDia(FECHADO, 'lt', true)).toBeNull();
    expect(leituraGapDia(undefined, 'lt', false)).toBeNull();
  });
});
