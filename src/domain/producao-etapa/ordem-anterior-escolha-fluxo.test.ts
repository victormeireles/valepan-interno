import { describe, expect, it } from 'vitest';
import { resolveEtapaContinuidade } from './etapa-continuidade-policy';
import {
  MENSAGEM_LANCAR,
  MENSAGEM_VERIFICAR,
  OrdemAnteriorEscolhaFluxo,
} from './ordem-anterior-escolha-fluxo';
import type { OrdemAnteriorCartao } from './ordem-anterior-lancamento';

const fluxo = new OrdemAnteriorEscolhaFluxo();

const cartao: OrdemAnteriorCartao = {
  ordemProducaoId: 'antiga',
  dataProducao: '2026-12-10',
  produto: 'HB Brioche 60g',
  produzido: 20,
  meta: 34,
  unidade: 'lt',
  faixa: 'ja-boleado',
  vaiReabrir: false,
  marcada: true,
};

describe('OrdemAnteriorEscolhaFluxo', () => {
  it('só verifica quando o diálogo de quantidade já ia aparecer', () => {
    const abaixo = resolveEtapaContinuidade({ totalProjetado: 10, metaReferencia: 34, unidade: 'lt' });
    const acima = resolveEtapaContinuidade({ totalProjetado: 40, metaReferencia: 34, unidade: 'lt' });
    expect(fluxo.precisaSoVerificar({ intent: 'salvar', continuidade: abaixo })).toBe(false);
    expect(fluxo.precisaSoVerificar({ intent: 'salvar-finalizar', continuidade: abaixo })).toBe(true);
    expect(fluxo.precisaSoVerificar({ intent: 'salvar', continuidade: acima })).toBe(true);
  });

  it('rede caída usa a frase da fase; 409 pergunta; seguir e gravado passam', () => {
    expect(fluxo.interpretarHttp({ fase: 'verificar', redeCaiu: true, status: 0, body: {} })).toEqual({
      tipo: 'falha',
      mensagem: MENSAGEM_VERIFICAR,
    });
    expect(fluxo.interpretarHttp({ fase: 'lancar', redeCaiu: true, status: 0, body: {} })).toEqual({
      tipo: 'falha',
      mensagem: MENSAGEM_LANCAR,
    });
    expect(
      fluxo.interpretarHttp({
        fase: 'lancar',
        redeCaiu: false,
        status: 409,
        body: { code: 'ordem-anterior', cartoes: [cartao] },
      }),
    ).toEqual({ tipo: 'perguntar', cartoes: [cartao] });
    expect(fluxo.interpretarHttp({ fase: 'verificar', redeCaiu: false, status: 200, body: { seguir: true } })).toEqual({
      tipo: 'seguir',
    });
    expect(fluxo.interpretarHttp({ fase: 'lancar', redeCaiu: false, status: 200, body: { loteId: 'l1' } })).toEqual({
      tipo: 'gravado',
    });
  });

  it('erro do servidor aparece como veio; os outros erros usam a frase da fase', () => {
    expect(
      fluxo.interpretarHttp({
        fase: 'lancar',
        redeCaiu: false,
        status: 400,
        body: { error: 'Não deu para reabrir.' },
      }),
    ).toEqual({ tipo: 'falha', mensagem: 'Não deu para reabrir.' });
    expect(fluxo.interpretarHttp({ fase: 'lancar', redeCaiu: false, status: 500, body: {} })).toEqual({
      tipo: 'falha',
      mensagem: MENSAGEM_LANCAR,
    });
  });

  it('depois da marca, continuidade usa produzido do cartão mais a quantidade nova', () => {
    expect(fluxo.depoisDaMarca({ cartao, quantidadeNova: 15, intent: 'salvar' })).toEqual({
      mostrarContinuidade: true,
      continuaProduzindo: true,
    });
    expect(fluxo.depoisDaMarca({ cartao, quantidadeNova: 1, intent: 'salvar-finalizar' })).toEqual({
      mostrarContinuidade: true,
      continuaProduzindo: false,
    });
    const cheio: OrdemAnteriorCartao = { ...cartao, produzido: 30, meta: 34 };
    expect(fluxo.depoisDaMarca({ cartao: cheio, quantidadeNova: 1, intent: 'salvar' })).toEqual({
      mostrarContinuidade: false,
      continuaProduzindo: true,
    });
  });
});
