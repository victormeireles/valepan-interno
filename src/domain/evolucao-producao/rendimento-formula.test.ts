import { describe, expect, it } from 'vitest';
import { RendimentoFormula } from './rendimento-formula';
import { SaldoOrigem } from './saldo-origem';

describe('RendimentoFormula', () => {
  const formula = new RendimentoFormula();

  it('aceite: 9.200 embalados e 100 descartados não viram 8% de perda', () => {
    expect(formula.taxa(9200, 10000)).toEqual({ pct: 92, semBase: false, divergencia: false });
    expect(formula.descarte(100, 10000)).toBe(1);
    expect(formula.descarte(800, 10000)).toBe(8);
  });

  it('denominador zero é sem base e rendimento acima de 100% fica visível', () => {
    expect(formula.taxa(0, 0)).toEqual({ pct: null, semBase: true, divergencia: false });
    expect(formula.taxa(150, 100)).toEqual({ pct: 150, semBase: false, divergencia: true });
    expect(formula.taxa(0, 100).pct).toBe(0);
  });
});

describe('SaldoOrigem', () => {
  const saldo = new SaldoOrigem();

  it('aceite: etapa finalizada sem descarte registrado não aumenta a perda', () => {
    const resultado = saldo.classificar({
      boleado: 100,
      assado: 80,
      embalado: 80,
      descarteFermentacao: 0,
      descarteForno: 0,
      fermentacaoFinalizada: true,
      fornoFinalizada: true,
    });
    expect(resultado.descarte).toBe(0);
    expect(resultado.aguardandoForno).toBe(0);
    expect(resultado.semConciliacao).toBe(20);
  });

  it('deixa o saldo em aberto como aguardando e o descarte só no valor registrado', () => {
    const resultado = saldo.classificar({
      boleado: 10000,
      assado: 10000,
      embalado: 9200,
      descarteFermentacao: 0,
      descarteForno: 100,
      fermentacaoFinalizada: true,
      fornoFinalizada: false,
    });
    expect(resultado.aguardandoEmbalagem).toBe(700);
    expect(resultado.descarte).toBe(100);
    expect(resultado.semConciliacao).toBe(0);
  });
});
