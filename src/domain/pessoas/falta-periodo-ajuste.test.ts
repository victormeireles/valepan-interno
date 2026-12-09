import { describe, expect, it } from 'vitest';
import { FaltaPeriodoAjuste } from './falta-periodo-ajuste';

describe('FaltaPeriodoAjuste', () => {
  const ajuste = new FaltaPeriodoAjuste();
  const atuais = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'];

  it('separa os dias que entram ao esticar o fim e deixa o sábado de fora', () => {
    expect(ajuste.separar(atuais, [...atuais, '2026-12-04', '2026-12-05', '2026-12-07'])).toEqual({
      incluir: ['2026-12-04', '2026-12-07'],
      retirar: [],
      manter: atuais,
    });
  });

  it('separa os dias que saem ao encurtar o período', () => {
    expect(ajuste.separar(atuais, ['2026-11-30', '2026-12-01'])).toEqual({
      incluir: [],
      retirar: ['2026-12-02', '2026-12-03'],
      manter: ['2026-11-30', '2026-12-01'],
    });
  });

  it('aponta só o dia novo que já tem falta', () => {
    const pedido = ajuste.separar(atuais, [...atuais, '2026-12-04', '2026-12-07']);
    expect(ajuste.conflitos(pedido.incluir, ['2026-11-30'])).toEqual([]);
    expect(ajuste.conflitos(pedido.incluir, ['2026-12-07'])).toEqual(['2026-12-07']);
  });
});
