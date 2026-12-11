import { describe, expect, it } from 'vitest';
import { CoberturaPedido } from './cobertura-pedido';
import { DIMENSOES_ZERADAS, type FatorOrdem, type LancamentoNormalizado, type OrdemContexto } from './evolucao-tipos';

const FATOR: FatorOrdem = { unidades: 1000, assadeiras: 100, caixas: 20, pacotes: 0 };
const RECORTE = { inicio: '2026-12-01', fim: '2026-12-10', corteMinutos: null };
const FILTRO = { familiaId: null, produtoId: null };
const HOJE = '2026-12-10';

function ordem(parcial: Partial<OrdemContexto> = {}): OrdemContexto {
  return {
    id: 'op',
    data: HOJE,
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

function boleado(parcial: Partial<LancamentoNormalizado> = {}): LancamentoNormalizado {
  return {
    id: 'l',
    etapa: 'boleado',
    dataCivil: '2026-12-07',
    minutos: 600,
    ordemId: 'op',
    dataOrigem: '2026-12-07',
    produtoOrdemId: 'tradicional',
    produtoLancamentoId: 'tradicional',
    familiaOrdemId: 'hb',
    familiaLancamentoId: 'hb',
    produtoNome: 'Tradicional',
    familiaNome: 'Hambúrguer',
    ordemRotulo: '#1 · Tradicional',
    paes: 800,
    fora: DIMENSOES_ZERADAS,
    contado: DIMENSOES_ZERADAS,
    medidas: { lt: 80, cx: 16, un: 800 },
    ...parcial,
  };
}

describe('CoberturaPedido', () => {
  const cobertura = new CoberturaPedido();

  it('conta ordem fechada: pedido da OP e o que foi boleado', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ fermentacaoFinalizada: true })],
      lancamentos: [boleado({ dataCivil: HOJE, minutos: 100 })],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 800,
    });
    expect(resultado).toMatchObject({
      pedido: { lt: 100, cx: 20, un: 1000 },
      boleado: { lt: 80, cx: 16, un: 800 },
      ordens: 1,
      abertas: 0,
    });
  });

  it('deixa a ordem de hoje aberta mesmo depois das 6h', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ data: HOJE })],
      lancamentos: [boleado({ dataCivil: HOJE, minutos: 400 })],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 800,
    });
    expect(resultado).toMatchObject({ ordens: 0, abertas: 1, boleado: { lt: 0 } });
  });

  it('deixa a ordem de ontem aberta antes das 6h', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ data: '2026-12-09' })],
      lancamentos: [boleado({ dataCivil: '2026-12-09' })],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 5 * 60 + 59,
    });
    expect(resultado).toMatchObject({ ordens: 0, abertas: 1, pedido: { lt: 0 } });
  });

  it('fecha a fermentação da ordem de ontem a partir das 6h', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ data: '2026-12-09' })],
      lancamentos: [boleado({ dataCivil: '2026-12-09' })],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 6 * 60,
    });
    expect(resultado).toMatchObject({ pedido: { lt: 100 }, boleado: { lt: 80 }, ordens: 1, abertas: 0 });
  });

  it('fecha ordem anterior a ontem mesmo de madrugada', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ data: '2026-12-07' })],
      lancamentos: [boleado()],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 3 * 60,
    });
    expect(resultado).toMatchObject({ pedido: { lt: 100 }, boleado: { lt: 80 }, ordens: 1, abertas: 0 });
  });

  it('soma falta integral quando a ordem antiga não tem boleado', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ data: '2026-12-07' })],
      lancamentos: [],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 800,
    });
    expect(resultado.pedido.lt).toBe(100);
    expect(resultado.boleado.lt).toBe(0);
  });

  it('ignora ordem fora do recorte e lançamento que não é boleado', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ id: 'fora', data: '2026-11-01', fermentacaoFinalizada: true })],
      lancamentos: [boleado({ etapa: 'assado', ordemId: 'fora', dataCivil: '2026-11-01' })],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 800,
    });
    expect(resultado.ordens).toBe(0);
    expect(resultado.boleado.lt).toBe(0);
  });

  it('soma assado e embalado das mesmas ordens fechadas', () => {
    const resultado = cobertura.calcular({
      ordens: [ordem({ fermentacaoFinalizada: true })],
      lancamentos: [
        boleado({ id: 'b', dataCivil: HOJE, minutos: 100 }),
        boleado({ id: 'a', etapa: 'assado', dataCivil: HOJE, minutos: 200, medidas: { lt: 70, cx: 14, un: 700 } }),
        boleado({ id: 'e', etapa: 'embalado', dataCivil: HOJE, minutos: 300, medidas: { lt: 60, cx: 12, un: 600 } }),
        boleado({ id: 'depois', etapa: 'embalado', dataCivil: HOJE, minutos: 900, medidas: { lt: 10, cx: 2, un: 100 } }),
      ],
      recorte: RECORTE,
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 800,
    });
    expect(resultado.boleado.lt).toBe(80);
    expect(resultado.assado.lt).toBe(70);
    expect(resultado.embalado.lt).toBe(60);
  });

  it('separa o gap pela data da ordem', () => {
    const mapa = cobertura.porDia({
      ordens: [
        ordem({ id: 'ontem', data: '2026-12-09' }),
        ordem({ id: 'hoje', data: HOJE }),
      ],
      lancamentos: [
        boleado({ id: 'b1', ordemId: 'ontem', dataCivil: '2026-12-09', medidas: { lt: 90, cx: 18, un: 900 } }),
        boleado({ id: 'b2', ordemId: 'hoje', dataCivil: HOJE, minutos: 400, medidas: { lt: 40, cx: 8, un: 400 } }),
      ],
      filtro: FILTRO,
      hoje: HOJE,
      agoraMinutos: 8 * 60,
    });
    expect(mapa['2026-12-09']).toMatchObject({ pedido: { lt: 100 }, boleado: { lt: 90 }, ordens: 1, abertas: 0 });
    expect(mapa[HOJE]).toMatchObject({ ordens: 0, abertas: 1, boleado: { lt: 0 } });
  });
});
