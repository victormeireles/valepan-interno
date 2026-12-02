import { describe, expect, it } from 'vitest';
import {
  colunasComSaldoExtra,
  quantidadesIguais,
} from './stock-quantity-columns';

const zero = { caixas: 0, pacotes: 0, unidades: 0, kg: 0 };

describe('colunasComSaldoExtra', () => {
  it('abre unidade e kg quando Sem lote tem quantidade nessas colunas', () => {
    expect(colunasComSaldoExtra(
      { cx: true, pct: true, un: false, kg: false },
      [{ ...zero, unidades: -1, kg: 0.5 }],
    )).toEqual({ cx: true, pct: true, un: true, kg: true });
  });

  it('não esconde coluna que já estava visível', () => {
    expect(colunasComSaldoExtra(
      { cx: true, pct: true, un: true, kg: false },
      [zero],
    )).toEqual({ cx: true, pct: true, un: true, kg: false });
  });
});

describe('quantidadesIguais', () => {
  it('detecta quando o total carregado para os lotes ficou desatualizado', () => {
    expect(quantidadesIguais(
      { ...zero, caixas: 2 },
      { ...zero, caixas: 1 },
    )).toBe(false);
    expect(quantidadesIguais(
      { ...zero, caixas: 2 },
      { ...zero, caixas: 2 },
    )).toBe(true);
  });
});
