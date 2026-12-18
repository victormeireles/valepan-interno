import type { ReclamacaoPeriodo } from '@/domain/reclamacoes/reclamacao-painel-types';
import { formatarDataIsoPtBr } from '@/domain/reclamacoes/reclamacao-data';

export const COR_PRINCIPAL = '#a3325a';
export const COR_OUTROS = '#d97706';

export function formatarCaixas(caixas: number): string {
  const casas = caixas > 0 && caixas < 10 ? 1 : 0;
  return caixas.toLocaleString('pt-BR', { maximumFractionDigits: casas });
}

export function formatarPorMil(porMil: number): string {
  return porMil.toLocaleString('pt-BR', { maximumFractionDigits: porMil < 10 ? 1 : 0 });
}

export function contarReclamacoes(total: number): string {
  return total === 1 ? '1 reclamação' : `${total} reclamações`;
}

export function diaMes(iso: string): string {
  return formatarDataIsoPtBr(iso).slice(0, 5);
}

export function rotuloPeriodo({ inicio, fim }: ReclamacaoPeriodo): string {
  return inicio === fim
    ? formatarDataIsoPtBr(inicio)
    : `${diaMes(inicio)} a ${formatarDataIsoPtBr(fim)}`;
}

/** Topo do eixo em 1, 2, 4, 6, 8 ou 10 vezes uma potência de dez. */
export function topoDoEixo(maximo: number): number {
  if (maximo <= 4) return 4;
  const potencia = 10 ** Math.floor(Math.log10(maximo));
  const passo = [1, 2, 4, 6, 8, 10].find((n) => n * potencia >= maximo) ?? 10;
  return passo * potencia;
}
