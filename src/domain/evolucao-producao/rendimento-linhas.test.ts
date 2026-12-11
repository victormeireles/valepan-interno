import { describe, expect, it } from 'vitest';
import { RendimentoLinhas } from './rendimento-linhas';
import { DIMENSOES_ZERADAS, type LancamentoNormalizado, type OrdemContexto } from './evolucao-tipos';

const HOJE = '2026-12-10';

function ordem(): OrdemContexto {
  return {
    id: 'op',
    data: '2026-12-01',
    produtoId: 'pao',
    familiaId: 'frances',
    produtoNome: 'Pão Francês',
    familiaNome: 'Francês',
    rotulo: '#1 · Pão Francês',
    fator: { unidades: 24, assadeiras: 1, caixas: 0, pacotes: 0 },
    fermentacaoFinalizada: true,
    fornoFinalizada: true,
  };
}

function lancamento(parcial: Partial<LancamentoNormalizado>): LancamentoNormalizado {
  return {
    id: 'l',
    etapa: 'boleado',
    dataCivil: '2026-12-01',
    minutos: 7 * 60,
    ordemId: 'op',
    dataOrigem: '2026-12-01',
    produtoOrdemId: 'pao',
    produtoLancamentoId: 'pao',
    familiaOrdemId: 'frances',
    familiaLancamentoId: 'frances',
    produtoNome: 'Pão Francês',
    familiaNome: 'Francês',
    ordemRotulo: '#1 · Pão Francês',
    paes: 100,
    fora: { ...DIMENSOES_ZERADAS },
    contado: { ...DIMENSOES_ZERADAS, unidades: 100 },
    medidas: { lt: 0, cx: 0, un: parcial.paes ?? 100 },
    ...parcial,
  };
}

describe('RendimentoLinhas', () => {
  const linhas = new RendimentoLinhas();

  it('não trata pacote sem fator como divergência', () => {
    const resultado = linhas.montar({
      lancamentos: [
        lancamento({ id: 'b', etapa: 'boleado', paes: 100 }),
        lancamento({
          id: 'e',
          etapa: 'embalado',
          paes: 100,
          fora: { ...DIMENSOES_ZERADAS, pacotes: 3 },
        }),
      ],
      perdas: [],
      ordensAtribuicao: [ordem()],
      ordens: [ordem()],
      hoje: HOJE,
    });
    const linha = resultado.linhas[0];
    expect(linha?.divergencia).toBe(false);
    expect(linha?.fora).toContain('3 PCT');
  });

  it('marca divergência quando o rendimento passa de 100%', () => {
    const resultado = linhas.montar({
      lancamentos: [
        lancamento({ id: 'b', etapa: 'boleado', paes: 100 }),
        lancamento({ id: 'e', etapa: 'embalado', paes: 150 }),
      ],
      perdas: [],
      ordensAtribuicao: [ordem()],
      ordens: [ordem()],
      hoje: HOJE,
    });
    expect(resultado.linhas[0]?.divergencia).toBe(true);
    expect(resultado.linhas[0]?.fora).toBeNull();
  });

  it('marca divergência no embalado sem ordem', () => {
    const resultado = linhas.montar({
      lancamentos: [lancamento({ id: 'solto', etapa: 'embalado', ordemId: null, paes: 40 })],
      perdas: [],
      ordensAtribuicao: [],
      ordens: [],
      hoje: HOJE,
    });
    expect(resultado.linhas[0]).toMatchObject({ ordemId: null, divergencia: true, embalado: 40 });
  });
});
