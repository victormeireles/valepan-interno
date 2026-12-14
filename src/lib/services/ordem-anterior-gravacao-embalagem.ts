import { OrdemAnteriorAcao } from '@/domain/producao-etapa/ordem-anterior-lancamento';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import type { AvaliarOrdemAnteriorConsulta } from './ordem-anterior-lancamento-consulta';

const ERRO_REABRIR = 'Não deu para reabrir.' as const;
export const ERRO_LOTE_APOS_REABRIR =
  'A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.' as const;

type CartaoPerguntaEmbalagem = {
  ordemProducaoId: string;
  marcada: boolean;
};

type AvaliacaoGravacaoEmbalagem =
  | { tipo: 'perguntar'; cartoes: ReadonlyArray<CartaoPerguntaEmbalagem> }
  | { tipo: 'seguir' }
  | { tipo: 'gravar' };

export type EntradaGravacaoEmbalagem<T> = {
  ordem: OrdemProducaoRecord;
  agora: Date;
  destinoConfirmado: boolean;
  somenteVerificar: boolean;
  consulta: {
    avaliar: (input: AvaliarOrdemAnteriorConsulta) => Promise<AvaliacaoGravacaoEmbalagem>;
  };
  reabrir: (ordemId: string, etapa: 'embalagem') => Promise<unknown>;
  criar: () => Promise<T>;
};

export type RespostaGravacaoEmbalagem<T> =
  | { status: 409; body: { code: 'ordem-anterior'; cartoes: ReadonlyArray<CartaoPerguntaEmbalagem> } }
  | { status: 200; body: { seguir: true } }
  | { status: 400; body: { error: typeof ERRO_REABRIR } }
  | { status: 500; body: { error: typeof ERRO_LOTE_APOS_REABRIR } }
  | { status: 200; body: T };

class GravacaoEmbalagemDecisor {
  async decidir<T>(input: EntradaGravacaoEmbalagem<T>): Promise<RespostaGravacaoEmbalagem<T>> {
    const avaliacao = await this.avaliarOuSeguir(input);
    if (avaliacao.tipo === 'perguntar') {
      return { status: 409, body: { code: 'ordem-anterior', cartoes: avaliacao.cartoes } };
    }
    if (avaliacao.tipo === 'seguir') return { status: 200, body: { seguir: true } };
    return this.gravar(input);
  }

  private async avaliarOuSeguir<T>(
    input: EntradaGravacaoEmbalagem<T>,
  ): Promise<AvaliacaoGravacaoEmbalagem> {
    try {
      return await input.consulta.avaliar({
        etapa: 'embalagem',
        ordem: input.ordem,
        agora: input.agora,
        destinoConfirmado: input.destinoConfirmado,
        somenteVerificar: input.somenteVerificar,
      });
    } catch {
      const tipo = new OrdemAnteriorAcao().seConsultaFalhar(input.somenteVerificar);
      return tipo === 'seguir' ? { tipo: 'seguir' } : { tipo: 'gravar' };
    }
  }

  private async gravar<T>(
    input: EntradaGravacaoEmbalagem<T>,
  ): Promise<RespostaGravacaoEmbalagem<T>> {
    if (!input.ordem.embalagemFinalizada) return this.criar(input, false);
    const falha = await this.reabrir(input);
    if (falha) return falha;
    return this.criar(input, true);
  }

  private async reabrir<T>(
    input: EntradaGravacaoEmbalagem<T>,
  ): Promise<RespostaGravacaoEmbalagem<T> | null> {
    try {
      await input.reabrir(input.ordem.id, 'embalagem');
      return null;
    } catch {
      return { status: 400, body: { error: ERRO_REABRIR } };
    }
  }

  private async criar<T>(
    input: EntradaGravacaoEmbalagem<T>,
    reabriu: boolean,
  ): Promise<RespostaGravacaoEmbalagem<T>> {
    try {
      return { status: 200, body: await input.criar() };
    } catch (error) {
      if (!reabriu) throw error;
      return { status: 500, body: { error: ERRO_LOTE_APOS_REABRIR } };
    }
  }
}

export function decidirGravacaoEmbalagem<T>(
  input: EntradaGravacaoEmbalagem<T>,
): Promise<RespostaGravacaoEmbalagem<T>> {
  return new GravacaoEmbalagemDecisor().decidir(input);
}
