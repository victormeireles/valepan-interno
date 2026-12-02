import { describe, expect, it } from 'vitest';
import {
  calcularSemLote,
  erroLinhasContagem,
  planejarContagem,
} from './estoque-saldo-lote-calculo';

const q = (caixas: number, pacotes = 0, unidades = 0, kg = 0) => ({
  caixas,
  pacotes,
  unidades,
  kg,
});

describe('calcularSemLote', () => {
  it('fecha a conta e aceita negativo', () => {
    expect(calcularSemLote(q(8), [{ quantidade: q(10) }])).toEqual(q(-2));
    expect(calcularSemLote(q(10, 1), [])).toEqual(q(10, 1));
  });
});

describe('planejarContagem', () => {
  const lote = {
    dataFabricacao: '2026-06-08',
    numeroLote: 159,
    quantidade: q(2),
  };

  it('não grava quando a contagem repete o saldo e Sem lote está zerado', () => {
    expect(
      planejarContagem({
        totalAtual: q(2),
        lotesAtuais: [lote],
        linhas: [{ dataFabricacao: '2026-06-08', quantidade: q(2) }],
      }),
    ).toEqual([]);
  });

  it('substitui lotes, inclui lote novo e zera Sem lote por último', () => {
    expect(
      planejarContagem({
        totalAtual: q(7),
        lotesAtuais: [lote],
        linhas: [
          { dataFabricacao: '2026-06-10', quantidade: q(3) },
          { dataFabricacao: '2026-06-08', quantidade: q(1) },
        ],
      }),
    ).toEqual([
      { delta: q(-1), dataFabricacao: '2026-06-08', numeroLote: 159 },
      { delta: q(3), dataFabricacao: '2026-06-10', numeroLote: 161 },
      { delta: q(-5), dataFabricacao: null, numeroLote: null },
    ]);
  });

  it('lista vazia zera lotes e Sem lote', () => {
    const plano = planejarContagem({
      totalAtual: q(7),
      lotesAtuais: [lote],
      linhas: [],
    });
    expect(plano).toEqual([
      { delta: q(-2), dataFabricacao: '2026-06-08', numeroLote: 159 },
      { delta: q(-5), dataFabricacao: null, numeroLote: null },
    ]);
  });

  it('recusa data repetida, inválida, vazia e quantidade negativa', () => {
    expect(
      erroLinhasContagem([
        { dataFabricacao: '2026-06-08', quantidade: q(1) },
        { dataFabricacao: '2026-06-08', quantidade: q(2) },
      ]),
    ).toBe('Data de fabricação repetida.');
    expect(
      erroLinhasContagem([{ dataFabricacao: '', quantidade: q(1) }]),
    ).toBe('Informe a data de fabricação.');
    expect(
      erroLinhasContagem([
        { dataFabricacao: '2026-02-30', quantidade: q(1) },
      ]),
    ).toBe('Data de fabricação inválida.');
    expect(
      erroLinhasContagem([
        { dataFabricacao: '2026-06-08', quantidade: q(1) },
        { dataFabricacao: '2026-06-08T00:00', quantidade: q(1) },
      ]),
    ).toBe('Data de fabricação inválida.');
    expect(
      erroLinhasContagem([
        { dataFabricacao: '2026-06-08', quantidade: q(-1) },
      ]),
    ).toBe('Quantidade do lote não pode ser negativa.');
    expect(() =>
      planejarContagem({
        totalAtual: q(0),
        lotesAtuais: [],
        linhas: [
          { dataFabricacao: '2026-06-08', quantidade: q(1) },
          { dataFabricacao: '2026-06-08', quantidade: q(1) },
        ],
      }),
    ).toThrow('Data de fabricação repetida.');
  });
});
