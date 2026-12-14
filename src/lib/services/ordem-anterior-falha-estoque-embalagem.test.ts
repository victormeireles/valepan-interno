import { describe, expect, it } from 'vitest';
import { escolherFalhaEstoqueEmbalagem } from './ordem-anterior-falha-estoque-embalagem';

const FRASE = 'A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.';

describe('escolherFalhaEstoqueEmbalagem', () => {
  it('reabriu e o lote compensado devolve 500 com a frase', () => {
    expect(
      escolherFalhaEstoqueEmbalagem({
        etapaReaberta: true,
        loteCompensado: true,
        erroEstoque: { status: 400, error: 'Sem saldo' },
      }),
    ).toEqual({ origem: 'reabertura', status: 500, error: FRASE });
  });

  it('etapa já aberta mantém o erro de estoque', () => {
    const erroEstoque = { status: 400, error: 'Sem saldo' };
    expect(
      escolherFalhaEstoqueEmbalagem({
        etapaReaberta: false,
        loteCompensado: true,
        erroEstoque,
      }),
    ).toEqual({ origem: 'estoque', status: 400, error: 'Sem saldo' });
  });

  it('reabriu sem compensar o lote mantém o erro de estoque', () => {
    expect(
      escolherFalhaEstoqueEmbalagem({
        etapaReaberta: true,
        loteCompensado: false,
        erroEstoque: { status: 500, error: 'falha ao gravar movimento' },
      }),
    ).toEqual({ origem: 'estoque', status: 500, error: 'falha ao gravar movimento' });
  });
});
