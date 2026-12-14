import { OrdemAnteriorAcao } from '@/domain/producao-etapa/ordem-anterior-lancamento';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import type { AvaliarOrdemAnteriorConsulta } from './ordem-anterior-lancamento-consulta';

const ERRO_REABRIR = 'Não deu para reabrir.' as const;
const ERRO_LOTE_APOS_REABRIR =
  'A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.' as const;

type CartaoPerguntaForno = {
  ordemProducaoId: string;
  marcada: boolean;
};

type AvaliacaoGravacaoForno =
  | { tipo: 'perguntar'; cartoes: ReadonlyArray<CartaoPerguntaForno> }
  | { tipo: 'seguir' }
  | { tipo: 'gravar' };

export type EntradaGravacaoForno<T> = {
  ordem: OrdemProducaoRecord;
  agora: Date;
  destinoConfirmado: boolean;
  somenteVerificar: boolean;
  consulta: {
    avaliar: (input: AvaliarOrdemAnteriorConsulta) => Promise<AvaliacaoGravacaoForno>;
  };
  reabrir: (ordemId: string, etapa: 'forno') => Promise<unknown>;
  criar: () => Promise<T>;
};

export type RespostaGravacaoForno<T> =
  | { status: 409; body: { code: 'ordem-anterior'; cartoes: ReadonlyArray<CartaoPerguntaForno> } }
  | { status: 200; body: { seguir: true } }
  | { status: 400; body: { error: typeof ERRO_REABRIR } }
  | { status: 500; body: { error: typeof ERRO_LOTE_APOS_REABRIR } }
  | { status: 200; body: T };

class GravacaoFornoDecisor {
  async decidir<T>(input: EntradaGravacaoForno<T>): Promise<RespostaGravacaoForno<T>> {
    const avaliacao = await this.avaliarOuSeguir(input);
    if (avaliacao.tipo === 'perguntar') {
      return { status: 409, body: { code: 'ordem-anterior', cartoes: avaliacao.cartoes } };
    }
    if (avaliacao.tipo === 'seguir') return { status: 200, body: { seguir: true } };
    return this.gravar(input);
  }

  private async avaliarOuSeguir<T>(
    input: EntradaGravacaoForno<T>,
  ): Promise<AvaliacaoGravacaoForno> {
    try {
      return await input.consulta.avaliar({
        etapa: 'forno',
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

  private async gravar<T>(input: EntradaGravacaoForno<T>): Promise<RespostaGravacaoForno<T>> {
    if (!input.ordem.fornoFinalizada) return this.criar(input, false);
    const falha = await this.reabrir(input);
    if (falha) return falha;
    return this.criar(input, true);
  }

  private async reabrir<T>(
    input: EntradaGravacaoForno<T>,
  ): Promise<RespostaGravacaoForno<T> | null> {
    try {
      await input.reabrir(input.ordem.id, 'forno');
      return null;
    } catch {
      return { status: 400, body: { error: ERRO_REABRIR } };
    }
  }

  private async criar<T>(
    input: EntradaGravacaoForno<T>,
    reabriu: boolean,
  ): Promise<RespostaGravacaoForno<T>> {
    try {
      return { status: 200, body: await input.criar() };
    } catch (error) {
      if (!reabriu) throw error;
      return { status: 500, body: { error: ERRO_LOTE_APOS_REABRIR } };
    }
  }
}

export function decidirGravacaoForno<T>(
  input: EntradaGravacaoForno<T>,
): Promise<RespostaGravacaoForno<T>> {
  return new GravacaoFornoDecisor().decidir(input);
}
