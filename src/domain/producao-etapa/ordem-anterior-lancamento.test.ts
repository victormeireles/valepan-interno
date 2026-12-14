import { describe, expect, it } from 'vitest';
import {
  OrdemAnteriorAcao,
  OrdemAnteriorLancamento,
  OrdemAnteriorRealizado,
  rotuloQuantidadeLote,
  tituloDiaOrdem,
  type OrdemAnteriorEntrada,
} from './ordem-anterior-lancamento';

const agora = new Date('2026-12-11T15:00:00.000Z');
const regra = new OrdemAnteriorLancamento();
const acao = new OrdemAnteriorAcao();
const realizado = new OrdemAnteriorRealizado();

function entrada(parcial: Partial<OrdemAnteriorEntrada> & Pick<OrdemAnteriorEntrada, 'ordemProducaoId'>): OrdemAnteriorEntrada {
  return {
    dataProducao: '2026-12-11',
    ordemPlanejamento: 1,
    produtoId: 'pao',
    assadeiraId: '60',
    tipoEstoqueId: 'valepan',
    produto: 'HB Brioche 60g',
    produzido: 0,
    meta: 40,
    unidade: 'lt',
    realizadoAnterior: 0,
    realizadoAtual: 0,
    ultimoLoteAnteriorEm: null,
    finalizada: false,
    ...parcial,
  };
}

const aberta = entrada({
  ordemProducaoId: 'hoje',
  dataProducao: '2026-12-11',
  ordemPlanejamento: 2,
});

describe('OrdemAnteriorLancamento', () => {
  it('sem lote da etapa anterior nas últimas 6 horas, a lista vem vazia', () => {
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [aberta] })).toEqual([]);
  });

  it('com 6 horas ou mais, a lista vem vazia; com menos de 6 horas, entra', () => {
    const noLimite = entrada({
      ordemProducaoId: 'limite',
      dataProducao: '2026-12-10',
      realizadoAnterior: 34,
      realizadoAtual: 20,
      ultimoLoteAnteriorEm: new Date(agora.getTime() - 6 * 60 * 60 * 1000).toISOString(),
    });
    const recente = entrada({
      ordemProducaoId: 'recente',
      dataProducao: '2026-12-10',
      realizadoAnterior: 34,
      realizadoAtual: 20,
      produzido: 20,
      meta: 34,
      ultimoLoteAnteriorEm: new Date(agora.getTime() - 6 * 60 * 60 * 1000 + 1).toISOString(),
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [noLimite] })).toEqual([]);
    const cartoes = regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [recente] });
    expect(cartoes.map((c) => c.ordemProducaoId)).toEqual(['recente', 'hoje']);
  });

  it('assadeira diferente ou tipo de estoque diferente fica de fora', () => {
    const base = {
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: new Date(agora.getTime() - 60_000).toISOString(),
    };
    const outraAssadeira = entrada({ ...base, ordemProducaoId: 'a', assadeiraId: '80' });
    const outroTipo = entrada({ ...base, ordemProducaoId: 't', tipoEstoqueId: 'damiao' });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [outraAssadeira, outroTipo] })).toEqual([]);
  });

  it('no mesmo dia só entra planejamento menor; data mais antiga entra mesmo com planejamento maior', () => {
    const recente = new Date(agora.getTime() - 60_000).toISOString();
    const mesmoDiaDepois = entrada({
      ordemProducaoId: 'depois',
      ordemPlanejamento: 3,
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    const mesmoDiaAntes = entrada({
      ordemProducaoId: 'antes',
      ordemPlanejamento: 1,
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    const ontem = entrada({
      ordemProducaoId: 'ontem',
      dataProducao: '2026-12-10',
      ordemPlanejamento: 9,
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [mesmoDiaDepois] })).toEqual([]);
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [mesmoDiaAntes] })[0]?.ordemProducaoId).toBe('antes');
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [ontem] })[0]?.ordemProducaoId).toBe('ontem');
  });

  it('realizado igual ou maior fica de fora; menor entra, inclusive finalizada', () => {
    const recente = new Date(agora.getTime() - 60_000).toISOString();
    const igual = entrada({
      ordemProducaoId: 'igual',
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 10,
      ultimoLoteAnteriorEm: recente,
    });
    const maior = entrada({ ...igual, ordemProducaoId: 'maior', realizadoAtual: 11 });
    const menor = entrada({
      ordemProducaoId: 'menor',
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 9,
      finalizada: true,
      ultimoLoteAnteriorEm: recente,
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [igual, maior] })).toEqual([]);
    const cartoes = regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [menor] });
    expect(cartoes[0]).toMatchObject({ ordemProducaoId: 'menor', vaiReabrir: true, marcada: true, faixa: 'ja-boleado' });
  });

  it('várias antigas voltam todas; a mais antiga vem marcada; a aberta vem por último sem marca', () => {
    const recente = new Date(agora.getTime() - 60_000).toISOString();
    const dia10 = entrada({
      ordemProducaoId: 'd10',
      dataProducao: '2026-12-10',
      ordemPlanejamento: 2,
      realizadoAnterior: 34,
      realizadoAtual: 20,
      produzido: 20,
      meta: 34,
      assadeiraNome: '60g nova preta',
      temMultiplasAssadeirasCadastradas: true,
      assadeiraCorHex: '#6b4a42',
      ultimoLoteAnteriorEm: recente,
    });
    const dia11cedo = entrada({
      ordemProducaoId: 'd11a',
      ordemPlanejamento: 1,
      realizadoAnterior: 8,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    const cartoes = regra.avaliar({
      etapa: 'embalagem',
      agora,
      aberta,
      candidatas: [dia11cedo, dia10],
    });
    expect(cartoes.map((c) => c.ordemProducaoId)).toEqual(['d10', 'd11a', 'hoje']);
    expect(cartoes[0]).toMatchObject({
      marcada: true,
      faixa: 'ja-assado',
      assadeira: '60g nova preta',
      assadeiraCorHex: '#6b4a42',
    });
    expect(cartoes[1]).toMatchObject({ marcada: false, faixa: null });
    expect(cartoes[2]).toMatchObject({ faixa: 'voce-abriu', marcada: false, vaiReabrir: false });
  });

  it('lote no futuro não entra', () => {
    const futura = entrada({
      ordemProducaoId: 'futura',
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: new Date(agora.getTime() + 60_000).toISOString(),
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [futura] })).toEqual([]);
  });
});

describe('OrdemAnteriorAcao', () => {
  it('destino confirmado grava; com cartão pergunta; só verificar segue; senão grava', () => {
    const cartao = regra.avaliar({
      etapa: 'forno',
      agora,
      aberta,
      candidatas: [
        entrada({
          ordemProducaoId: 'antiga',
          dataProducao: '2026-12-10',
          realizadoAnterior: 10,
          realizadoAtual: 0,
          ultimoLoteAnteriorEm: new Date(agora.getTime() - 60_000).toISOString(),
        }),
      ],
    });
    expect(acao.decidir({ cartoes: cartao, destinoConfirmado: true, somenteVerificar: false })).toBe('gravar');
    expect(acao.decidir({ cartoes: cartao, destinoConfirmado: false, somenteVerificar: false })).toBe('perguntar');
    expect(acao.decidir({ cartoes: [], destinoConfirmado: false, somenteVerificar: true })).toBe('seguir');
    expect(acao.decidir({ cartoes: [], destinoConfirmado: false, somenteVerificar: false })).toBe('gravar');
    expect(acao.seConsultaFalhar(true)).toBe('seguir');
    expect(acao.seConsultaFalhar(false)).toBe('gravar');
  });
});

describe('OrdemAnteriorRealizado', () => {
  it('forno compara latas com latas e unidades com unidades', () => {
    expect(
      realizado.forno(
        'assadeiras',
        { assadeiras: 34, unidades: 800 },
        { assadeiras: 20, unidades: 400 },
      ),
    ).toEqual({ anterior: 34, atual: 20 });
    expect(
      realizado.forno(
        'unidades',
        { assadeiras: 0, unidades: 100 },
        { assadeiras: 0, unidades: 40 },
      ),
    ).toEqual({ anterior: 100, atual: 40 });
  });

  it('embalagem converte o forno em caixas; sem assadeira compara unidades', () => {
    expect(
      realizado.embalagem({
        assadeiraCtx: { unidadesPorAssadeira: 1, boxUnits: 2 },
        fornoAssadeiras: 260,
        fornoUnidades: 0,
        caixasEmbaladas: 100,
        unidadesEmbaladas: 0,
      }),
    ).toEqual({ anterior: 130, atual: 100 });
    expect(
      realizado.embalagem({
        assadeiraCtx: null,
        fornoAssadeiras: 0,
        fornoUnidades: 80,
        caixasEmbaladas: 0,
        unidadesEmbaladas: 30,
      }),
    ).toEqual({ anterior: 80, atual: 30 });
  });
});

describe('textos', () => {
  it('dia e quantidade do lote', () => {
    expect(tituloDiaOrdem('2026-12-10')).toBe('10/12');
    expect(rotuloQuantidadeLote({ caixas: 15, pacotes: 0, unidades: 0, kg: 0, unidadeForno: 'lt' })).toBe('15 lt');
    expect(rotuloQuantidadeLote({ caixas: 12, pacotes: 4, unidades: 0, kg: 0 })).toBe('12 cx · 4 pct');
  });
});
