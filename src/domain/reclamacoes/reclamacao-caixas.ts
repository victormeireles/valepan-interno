import type { ReclamacaoUnidade } from './reclamacao-unidade';

export type EmbalagemDoProduto = {
  unidadesPorCaixa: number | null;
  unidadesPorPacote: number | null;
};

export function pacotesEmCaixas(
  pacotes: number,
  { unidadesPorCaixa, unidadesPorPacote }: EmbalagemDoProduto,
): number | null {
  if (!unidadesPorCaixa || !unidadesPorPacote) return null;
  return (pacotes * unidadesPorPacote) / unidadesPorCaixa;
}

/** Nulo quando a quantidade não foi informada ou o produto não tem conversão. */
export function reclamacaoEmCaixas(
  quantidade: number | null,
  unidade: ReclamacaoUnidade | null,
  embalagem: EmbalagemDoProduto,
): number | null {
  if (quantidade == null || unidade == null) return null;
  return unidade === 'caixas' ? quantidade : pacotesEmCaixas(quantidade, embalagem);
}
