import { describe, expect, it } from 'vitest';
import { PaesEquivalentes } from './paes-equivalentes';
import type { LancamentoBruto } from './evolucao-tipos';

const FATOR = { unidades: 480, assadeiras: 20, caixas: 10, pacotes: 4 };

function bruto(parcial: Partial<LancamentoBruto>): LancamentoBruto {
  return {
    id: 'l1',
    etapa: 'boleado',
    produzidoEm: '2026-12-10T12:00:00-03:00',
    ordemId: 'op',
    dataOrigem: '2026-12-10',
    produtoOrdemId: 'p1',
    produtoLancamentoId: 'p1',
    familiaOrdemId: 'f1',
    familiaLancamentoId: 'f1',
    produtoNome: 'Tradicional',
    familiaNome: 'Hambúrguer',
    ordemRotulo: '#1 · Tradicional',
    latas: 0,
    caixas: 0,
    pacotes: 0,
    unidades: 0,
    kg: 0,
    fator: FATOR,
    mesmoProdutoDaOrdem: true,
    ...parcial,
  };
}

describe('PaesEquivalentes', () => {
  const conversor = new PaesEquivalentes();

  it('usa o fator da ordem nas latas e não soma as unidades do mesmo registro', () => {
    const convertido = conversor.converter(bruto({ latas: 10, unidades: 999 }));
    expect(convertido.paes).toBe(240);
    expect(convertido.contado.latas).toBe(10);
    expect(convertido.contado.unidades).toBe(0);
  });

  it('trata unidades soltas como pães já contados', () => {
    expect(conversor.converter(bruto({ unidades: 80, fator: null })).paes).toBe(80);
  });

  it('soma caixas e pacotes do mesmo lançamento e ignora unidades derivadas', () => {
    const convertido = conversor.converter(
      bruto({ etapa: 'embalado', caixas: 2, pacotes: 1, unidades: 500 }),
    );
    expect(convertido.paes).toBe(2 * 48 + 120);
    expect(convertido.fora.caixas).toBe(0);
  });

  it('não aplica o fator da ordem quando o SKU embalado é outro', () => {
    const convertido = conversor.converter(
      bruto({ etapa: 'embalado', caixas: 4, mesmoProdutoDaOrdem: false }),
    );
    expect(convertido.paes).toBe(0);
    expect(convertido.fora.caixas).toBe(4);
  });

  it('deixa quilo fora da comparação', () => {
    const convertido = conversor.converter(bruto({ etapa: 'embalado', kg: 3.5 }));
    expect(convertido.paes).toBe(0);
    expect(convertido.fora.kg).toBe(3.5);
  });
});
