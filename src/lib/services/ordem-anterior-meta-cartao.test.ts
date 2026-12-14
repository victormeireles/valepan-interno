import { describe, expect, it } from 'vitest';
import { resolveMetaEfetiva } from '@/domain/producao-etapa/etapa-meta-referencia-resolver';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { metaEmbalagemDoCartao } from './ordem-anterior-meta-cartao';

const ctx = { unidadesPorAssadeira: 1, boxUnits: 2 };

function ordem(parcial: Partial<OrdemProducaoRecord>): OrdemProducaoRecord {
  return {
    id: 'op',
    assadeiras: 700,
    quantidade: { caixas: 350, pacotes: 0, unidades: 700, kg: 0 },
    fornoMetaConfirmada: null,
    fermentacaoMetaConfirmada: null,
    ...parcial,
  } as OrdemProducaoRecord;
}

describe('metaEmbalagemDoCartao', () => {
  it('pedido em caixas usa a meta efetiva já em cx', () => {
    const atual = ordem({ fornoMetaConfirmada: 650 });
    expect(metaEmbalagemDoCartao(atual, ctx, 'cx', 350)).toBe(
      resolveMetaEfetiva('embalagem', atual, ctx),
    );
    expect(metaEmbalagemDoCartao(atual, ctx, 'cx', 350)).toBe(325);
  });

  it('pedido em unidades com forno confirmado usa o aProduzir da tela', () => {
    const atual = ordem({
      quantidade: { caixas: 0, pacotes: 0, unidades: 700, kg: 0 },
      fornoMetaConfirmada: 650,
    });
    expect(metaEmbalagemDoCartao(atual, ctx, 'un', 700)).toBe(
      resolveMetaEfetiva('embalagem', atual, ctx),
    );
    expect(metaEmbalagemDoCartao(atual, ctx, 'un', 700)).toBe(325);
  });

  it('pedido em pacotes com forno confirmado usa o aProduzir da tela', () => {
    const atual = ordem({
      quantidade: { caixas: 0, pacotes: 40, unidades: 0, kg: 0 },
      fornoMetaConfirmada: 650,
    });
    expect(metaEmbalagemDoCartao(atual, ctx, 'pct', 40)).toBe(
      resolveMetaEfetiva('embalagem', atual, ctx),
    );
    expect(metaEmbalagemDoCartao(atual, ctx, 'pct', 40)).toBe(325);
  });

  it('pedido em kg com forno confirmado usa o aProduzir da tela', () => {
    const atual = ordem({
      quantidade: { caixas: 0, pacotes: 0, unidades: 0, kg: 12 },
      fornoMetaConfirmada: 650,
    });
    expect(metaEmbalagemDoCartao(atual, ctx, 'kg', 12)).toBe(
      resolveMetaEfetiva('embalagem', atual, ctx),
    );
    expect(metaEmbalagemDoCartao(atual, ctx, 'kg', 12)).toBe(325);
  });

  it('ordem sem assadeira mantém a meta confirmada já em unidades', () => {
    const atual = ordem({
      fornoMetaConfirmada: 200,
      quantidade: { caixas: 0, pacotes: 0, unidades: 240, kg: 0 },
    });
    expect(metaEmbalagemDoCartao(atual, null, 'un', 240)).toBe(200);
  });

  it('sem confirmação mantém a meta que o card já exibe', () => {
    const atual = ordem({
      quantidade: { caixas: 0, pacotes: 40, unidades: 0, kg: 0 },
    });
    expect(metaEmbalagemDoCartao(atual, ctx, 'pct', 40)).toBe(40);
  });
});
