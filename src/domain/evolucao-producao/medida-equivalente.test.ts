import { describe, expect, it } from 'vitest';
import { medidasDoLancamento } from './medida-equivalente';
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

describe('medidas equivalentes', () => {
  it('guarda a lata lançada e converte para caixa e unidade', () => {
    const medidas = medidasDoLancamento(bruto({ latas: 10 }), 240);
    expect(medidas.lt).toBe(10);
    expect(medidas.un).toBe(240);
    expect(medidas.cx).toBe(5);
  });

  it('converte caixa e pacote para lata', () => {
    const medidas = medidasDoLancamento(bruto({ etapa: 'embalado', caixas: 2, pacotes: 1 }), 216);
    expect(medidas.cx).toBeCloseTo(4.5);
    expect(medidas.lt).toBeCloseTo(9);
    expect(medidas.un).toBe(216);
  });

  it('mantém a caixa quando o SKU embalado não herda o fator', () => {
    const medidas = medidasDoLancamento(
      bruto({ etapa: 'embalado', caixas: 4, mesmoProdutoDaOrdem: false, fator: null }),
      0,
    );
    expect(medidas).toEqual({ lt: 0, cx: 4, un: 0 });
  });
});