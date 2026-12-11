import {
  requerConfirmacao,
  resolveEtapaContinuidade,
  type EtapaContinuidadeResult,
} from './etapa-continuidade-policy';
import type { OrdemAnteriorCartao } from './ordem-anterior-lancamento';

export const MENSAGEM_VERIFICAR = 'Não deu para verificar. Tente de novo.';
export const MENSAGEM_LANCAR = 'Não deu para lançar.';

export type OrdemAnteriorRespostaHttp =
  | { tipo: 'perguntar'; cartoes: OrdemAnteriorCartao[] }
  | { tipo: 'seguir' }
  | { tipo: 'gravado' }
  | { tipo: 'falha'; mensagem: string };

type FaseHttp = 'verificar' | 'lancar';

type IntentSalvar = 'salvar' | 'salvar-finalizar';

type CorpoHttp = {
  code?: string;
  cartoes?: OrdemAnteriorCartao[];
  seguir?: boolean;
  error?: unknown;
};

export class OrdemAnteriorEscolhaFluxo {
  precisaSoVerificar(input: {
    intent: IntentSalvar;
    continuidade: EtapaContinuidadeResult;
  }): boolean {
    return requerConfirmacao(input.intent === 'salvar', input.continuidade);
  }

  interpretarHttp(input: {
    fase: FaseHttp;
    redeCaiu: boolean;
    status: number;
    body: CorpoHttp;
  }): OrdemAnteriorRespostaHttp {
    const mensagemFase = mensagemDaFase(input.fase);
    if (input.redeCaiu) return { tipo: 'falha', mensagem: mensagemFase };
    if (ehPerguntaOrdemAnterior(input.status, input.body)) {
      return { tipo: 'perguntar', cartoes: input.body.cartoes ?? [] };
    }
    if (input.status === 200) return respostaGravacao(input.body.seguir);
    if (typeof input.body.error === 'string' && input.body.error.length > 0) {
      return { tipo: 'falha', mensagem: input.body.error };
    }
    return { tipo: 'falha', mensagem: mensagemFase };
  }

  depoisDaMarca(input: {
    cartao: OrdemAnteriorCartao;
    quantidadeNova: number;
    intent: IntentSalvar;
  }): { mostrarContinuidade: boolean; continuaProduzindo: boolean } {
    const continuidade = resolveEtapaContinuidade({
      totalProjetado: input.cartao.produzido + input.quantidadeNova,
      metaReferencia: input.cartao.meta,
      unidade: input.cartao.unidade,
    });
    const continuaProduzindo = input.intent === 'salvar';
    return {
      mostrarContinuidade: requerConfirmacao(continuaProduzindo, continuidade),
      continuaProduzindo,
    };
  }
}

function mensagemDaFase(fase: FaseHttp): string {
  return fase === 'verificar' ? MENSAGEM_VERIFICAR : MENSAGEM_LANCAR;
}

function ehPerguntaOrdemAnterior(status: number, body: CorpoHttp): boolean {
  return status === 409 && body.code === 'ordem-anterior';
}

function respostaGravacao(seguir: boolean | undefined): OrdemAnteriorRespostaHttp {
  return seguir === true ? { tipo: 'seguir' } : { tipo: 'gravado' };
}
