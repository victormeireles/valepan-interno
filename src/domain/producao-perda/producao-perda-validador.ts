import {
  mensagemDataFuturaOuInvalida,
  mensagemEmbalagemSemProduto,
  mensagemFotoObrigatoria,
  mensagemObservacaoAcimaDoLimite,
  mensagemProdutoAtivoObrigatorio,
  mensagemQuantidadeInvalida,
  mensagemTurnoIndisponivel,
} from './producao-perda-mensagens';
import { parseQuantidade } from './producao-perda-quantidade';
import type { ProducaoPerdaEtapa } from './producao-perda-types';

const PADRAO_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const LIMITE_OBSERVACAO = 500;

export type PerdaRascunho = {
  etapa: ProducaoPerdaEtapa;
  data: string;
  hoje: string;
  turnoId: string;
  turnosAtivosIds: string[];
  produtoId: string | null;
  produtoAtivo: boolean | null;
  quantidadeTexto: string;
  observacao: string;
  temFoto: boolean;
};

export type PerdaValidada = {
  data: string;
  turnoId: string;
  produtoId: string | null;
  quantidade: number;
  observacao: string | null;
};

export type ResultadoValidacaoPerda =
  | { ok: true; valor: PerdaValidada }
  | { ok: false; mensagem: string };

type ValidacaoProduto =
  | { ok: true; produtoId: string | null }
  | { ok: false; mensagem: string };

type ValidacaoObservacao =
  | { ok: true; observacao: string | null }
  | { ok: false; mensagem: string };

export class ProducaoPerdaValidador {
  validar(input: PerdaRascunho): ResultadoValidacaoPerda {
    if (!this.dataValidaNaoFutura(input.data, input.hoje)) {
      return { ok: false, mensagem: mensagemDataFuturaOuInvalida() };
    }
    if (!this.turnoDisponivel(input.turnoId, input.turnosAtivosIds)) {
      return { ok: false, mensagem: mensagemTurnoIndisponivel() };
    }
    const resultadoProduto = this.validarProduto(
      input.etapa,
      input.produtoId,
      input.produtoAtivo,
    );
    if (!resultadoProduto.ok) {
      return resultadoProduto;
    }
    const quantidade = parseQuantidade(input.etapa, input.quantidadeTexto);
    if (quantidade === null) {
      return { ok: false, mensagem: mensagemQuantidadeInvalida() };
    }
    const resultadoObservacao = this.validarObservacao(input.observacao);
    if (!resultadoObservacao.ok) {
      return resultadoObservacao;
    }
    if (!input.temFoto) {
      return { ok: false, mensagem: mensagemFotoObrigatoria() };
    }
    return {
      ok: true,
      valor: {
        data: input.data,
        turnoId: input.turnoId,
        produtoId: resultadoProduto.produtoId,
        quantidade,
        observacao: resultadoObservacao.observacao,
      },
    };
  }

  private dataValidaNaoFutura(data: string, hoje: string): boolean {
    if (!this.dataIsoValida(data) || !this.dataIsoValida(hoje)) {
      return false;
    }
    return data <= hoje;
  }

  private dataIsoValida(valor: string): boolean {
    if (!PADRAO_DATA_ISO.test(valor)) {
      return false;
    }
    const [ano, mes, dia] = valor.split('-').map(Number);
    const dataUtc = new Date(Date.UTC(ano, mes - 1, dia));
    return (
      dataUtc.getUTCFullYear() === ano &&
      dataUtc.getUTCMonth() + 1 === mes &&
      dataUtc.getUTCDate() === dia
    );
  }

  private turnoDisponivel(turnoId: string, turnosAtivosIds: string[]): boolean {
    return turnoId.trim().length > 0 && turnosAtivosIds.includes(turnoId);
  }

  private validarProduto(
    etapa: ProducaoPerdaEtapa,
    produtoIdBruto: string | null,
    produtoAtivo: boolean | null,
  ): ValidacaoProduto {
    const produtoId = produtoIdBruto?.trim() || null;
    if (etapa === 'embalagem') {
      if (produtoId !== null) {
        return { ok: false, mensagem: mensagemEmbalagemSemProduto() };
      }
      return { ok: true, produtoId: null };
    }
    if (produtoId === null || produtoAtivo !== true) {
      return { ok: false, mensagem: mensagemProdutoAtivoObrigatorio() };
    }
    return { ok: true, produtoId };
  }

  private validarObservacao(observacaoBruta: string): ValidacaoObservacao {
    const observacaoLimpa = observacaoBruta.trim();
    if (observacaoLimpa.length > LIMITE_OBSERVACAO) {
      return { ok: false, mensagem: mensagemObservacaoAcimaDoLimite() };
    }
    return {
      ok: true,
      observacao: observacaoLimpa.length > 0 ? observacaoLimpa : null,
    };
  }
}

const validadorPerda = new ProducaoPerdaValidador();

export function validarPerda(input: PerdaRascunho): ResultadoValidacaoPerda {
  return validadorPerda.validar(input);
}
