import type { FiltroEvolucao, LancamentoNormalizado, OrdemContexto } from './evolucao-tipos';

export function lancamentoPassaFiltro(
  lancamento: LancamentoNormalizado,
  filtro: FiltroEvolucao,
): boolean {
  if (!familiaConfere(familiaDoLancamento(lancamento), filtro.familiaId)) return false;
  return produtoConfere(produtoDoLancamento(lancamento), filtro.produtoId);
}

export function ordemPassaFiltro(ordem: OrdemContexto, filtro: FiltroEvolucao): boolean {
  if (!familiaConfere(ordem.familiaId, filtro.familiaId)) return false;
  return produtoConfere(ordem.produtoId, filtro.produtoId);
}

function familiaDoLancamento(lancamento: LancamentoNormalizado): string | null {
  if (lancamento.etapa === 'embalado') return lancamento.familiaLancamentoId;
  return lancamento.familiaOrdemId;
}

function produtoDoLancamento(lancamento: LancamentoNormalizado): string | null {
  if (lancamento.etapa === 'embalado') return lancamento.produtoLancamentoId;
  return lancamento.produtoOrdemId;
}

function familiaConfere(atual: string | null, filtro: string | null): boolean {
  if (!filtro) return true;
  return atual === filtro;
}

function produtoConfere(atual: string | null, filtro: string | null): boolean {
  if (!filtro) return true;
  return atual === filtro;
}
