import { describe, expect, it } from 'vitest';
import { EvolucaoPainelMontador } from './evolucao-painel-montador';
import { EvolucaoPeriodo } from './evolucao-periodo';
import type { BlocoRendimento, EvolucaoPainel, FatorOrdem, LancamentoBruto, OrdemContexto } from './evolucao-tipos';

const FATOR: FatorOrdem = { unidades: 1000, assadeiras: 100, caixas: 20, pacotes: 0 };

function ordem(parcial: Partial<OrdemContexto> = {}): OrdemContexto {
  return {
    id: 'op-qua',
    data: '2026-12-09',
    produtoId: 'tradicional',
    familiaId: 'hb',
    produtoNome: 'Tradicional',
    familiaNome: 'Hambúrguer',
    rotulo: '#1 · Tradicional',
    fator: FATOR,
    fermentacaoFinalizada: false,
    fornoFinalizada: false,
    ...parcial,
  };
}

function lancamento(parcial: Partial<LancamentoBruto>): LancamentoBruto {
  return {
    id: 'l',
    etapa: 'boleado',
    produzidoEm: '2026-12-09T12:00:00-03:00',
    ordemId: 'op-qua',
    dataOrigem: '2026-12-09',
    produtoOrdemId: 'tradicional',
    produtoLancamentoId: 'tradicional',
    familiaOrdemId: 'hb',
    familiaLancamentoId: 'hb',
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

describe('EvolucaoPainelMontador', () => {
  const montador = new EvolucaoPainelMontador();
  const agora = new Date('2026-12-10T18:00:00.000Z');

  it('aceite: pão da quarta embalado na quinta entra no volume de quinta e no rendimento da quarta', () => {
    const painel = montador.montar({
      lancamentos: [
        lancamento({ id: 'b', etapa: 'boleado', latas: 100 }),
        lancamento({
          id: 'e',
          etapa: 'embalado',
          produzidoEm: '2026-12-10T14:00:00-03:00',
          caixas: 20,
        }),
      ],
      perdas: [],
      ordens: [ordem()],
      comparacao: new EvolucaoPeriodo().compararPersonalizado('2026-12-09', '2026-12-10', agora),
      hoje: '2026-12-10',
      agoraMinutos: 15 * 60,
      filtro: { familiaId: null, produtoId: null },
      familias: [],
      produtos: [],
      acompanhadaAte: '10/12 15h00',
    });

    const boleados = painel.volume.cartoes.find((cartao) => cartao.etapa === 'boleado');
    const embalados = painel.volume.cartoes.find((cartao) => cartao.etapa === 'embalado');
    expect(boleados?.atualPaes).toBe(1000);
    expect(boleados?.detalheAtual.latas).toBe(100);
    expect(embalados?.atualPaes).toBe(1000);
    expect(embalados?.detalheAtual.caixas).toBe(20);
    const dias = painel.volume.dias['2026-12-07'];
    expect(dias.find((dia) => dia.data === '2026-12-09')).toMatchObject({
      boleado: { lt: 100, cx: 20, un: 1000 },
      embalado: { lt: 0, cx: 0, un: 0 },
    });
    expect(dias.find((dia) => dia.data === '2026-12-10')).toMatchObject({
      boleado: { lt: 0, cx: 0, un: 0 },
      embalado: { lt: 100, cx: 20, un: 1000 },
      parcial: true,
    });
    expect(painel.volume.embalagem.recuperacao.caixas).toBe(20);
    expect(painel.volume.embalagem.plano.caixas).toBe(0);
    const rendimento = exigirRendimento(painel);
    const linha = rendimento.linhas.find((item) => item.ordemId === 'op-qua');
    expect(linha?.boleado).toBe(1000);
    expect(linha?.embalado).toBe(1000);
    expect(rendimento.linhas.filter((item) => item.embalado === 1000)).toHaveLength(1);
    expect(painel.pedido).toMatchObject({
      pedido: { lt: 100, cx: 20, un: 1000 },
      boleado: { lt: 100, cx: 20, un: 1000 },
      assado: { lt: 0, cx: 0, un: 0 },
      embalado: { lt: 100, cx: 20, un: 1000 },
      ordens: 1,
      abertas: 0,
    });
    expect(painel.pedidoAnterior.ordens).toBe(0);
  });

  it('aceite: com vínculo soma os SKUs da mesma ordem; sem vínculo marca divergência', () => {
    const comVinculo = exigirRendimento(montarSkus(true));
    expect(new EvolucaoPainelMontador().montarFuros(entradaSkus(true)).linhas).toEqual(comVinculo.linhas);
    const finalVinculo = comVinculo.cartoes.find((cartao) => cartao.id === 'final');
    expect(finalVinculo).toMatchObject({ pct: 100, divergencia: false, semBase: false });

    const semVinculo = exigirRendimento(montarSkus(false));
    const finalSolto = semVinculo.cartoes.find((cartao) => cartao.id === 'final');
    expect(finalSolto?.divergencia).toBe(true);
    expect(semVinculo.embaladoSemOrigemPaes).toBe(100);
    expect(semVinculo.linhas.find((item) => item.ordemId === 'op-qua')?.embalado).toBe(0);
  });

  it('não aplica o SKU final na fermentação', () => {
    const painel = montador.montar({
      lancamentos: [
        lancamento({ id: 'b', latas: 100, produtoOrdemId: 'tradicional' }),
        lancamento({
          id: 'e',
          etapa: 'embalado',
          produzidoEm: '2026-12-10T14:00:00-03:00',
          produtoLancamentoId: 'gergelim',
          produtoNome: 'Gergelim',
          mesmoProdutoDaOrdem: false,
          caixas: 4,
        }),
      ],
      perdas: [],
      ordens: [ordem()],
      comparacao: new EvolucaoPeriodo().compararPersonalizado('2026-12-09', '2026-12-10', agora),
      hoje: '2026-12-10',
      agoraMinutos: 15 * 60,
      filtro: { familiaId: null, produtoId: 'gergelim' },
      familias: [],
      produtos: [],
      acompanhadaAte: '10/12 15h00',
    });
    expect(painel.volume.cartoes.find((cartao) => cartao.etapa === 'boleado')?.atualPaes).toBe(0);
    expect(painel.volume.cartoes.find((cartao) => cartao.etapa === 'embalado')?.foraAtual.caixas).toBe(4);
    expect(painel.avisoSku).toContain('massa base');
  });

  it('omite o rendimento na carga de volume', () => {
    const painel = montador.montar({
      lancamentos: [],
      perdas: [],
      ordens: [],
      comparacao: new EvolucaoPeriodo().compararPersonalizado('2026-12-09', '2026-12-10', agora),
      hoje: '2026-12-10',
      agoraMinutos: 15 * 60,
      filtro: { familiaId: null, produtoId: null },
      familias: [],
      produtos: [],
      acompanhadaAte: '10/12 15h00',
      comRendimento: false,
    });
    expect(painel.rendimento).toBeNull();
    expect(painel.volume.semanas.length).toBeGreaterThan(0);
  });
});

function exigirRendimento(painel: EvolucaoPainel): BlocoRendimento {
  if (!painel.rendimento) throw new Error('Rendimento ausente.');
  return painel.rendimento;
}

function montarSkus(comOrdem: boolean) {
  return new EvolucaoPainelMontador().montar(entradaSkus(comOrdem));
}

function entradaSkus(comOrdem: boolean) {
  const agora = new Date('2026-12-10T18:00:00.000Z');
  return {
    lancamentos: [
      lancamento({ id: 'b', etapa: 'boleado', unidades: 100, latas: 0, fator: null }),
      lancamento({
        id: 'e1',
        etapa: 'embalado',
        produzidoEm: '2026-12-09T16:00:00-03:00',
        unidades: 60,
        fator: null,
        ordemId: comOrdem ? 'op-qua' : null,
        produtoLancamentoId: 'tradicional',
      }),
      lancamento({
        id: 'e2',
        etapa: 'embalado',
        produzidoEm: '2026-12-09T17:00:00-03:00',
        unidades: 40,
        fator: null,
        ordemId: comOrdem ? 'op-qua' : null,
        produtoLancamentoId: 'gergelim',
        produtoNome: 'Gergelim',
        mesmoProdutoDaOrdem: false,
      }),
    ],
    perdas: [],
    ordens: [ordem({ fator: { unidades: 100, assadeiras: 0, caixas: 0, pacotes: 0 } })],
    comparacao: new EvolucaoPeriodo().compararPersonalizado('2026-12-09', '2026-12-09', agora),
    hoje: '2026-12-10',
    agoraMinutos: 15 * 60,
    filtro: { familiaId: null, produtoId: null },
    familias: [],
    produtos: [],
    acompanhadaAte: '10/12 15h00',
  };
}
