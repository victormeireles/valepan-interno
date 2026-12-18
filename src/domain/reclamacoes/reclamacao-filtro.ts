import { addDaysIso } from '@/domain/insumos/insumo-compra-data-offset';
import type { ReclamacaoPeriodo } from './reclamacao-painel-types';
import type { ReclamacaoListFiltro } from './reclamacao-types';

const DIAS_DO_FILTRO_PADRAO = 30;

export function inicioDoPeriodoPadrao(hoje: string): string {
  return addDaysIso(hoje, 1 - DIAS_DO_FILTRO_PADRAO);
}

export function reclamacaoFiltroPadrao(hoje: string): ReclamacaoListFiltro {
  return {
    clienteId: null,
    produtoId: null,
    categoriaId: null,
    base: 'fabricacao',
    de: inicioDoPeriodoPadrao(hoje),
    ate: hoje,
  };
}

/** A semana ou o dia escolhido no painel vale mais que o período do filtro. */
export function filtroDaLista(
  filtro: ReclamacaoListFiltro,
  recorte: ReclamacaoPeriodo | null,
): ReclamacaoListFiltro {
  return recorte ? { ...filtro, de: recorte.inicio, ate: recorte.fim } : filtro;
}

export function dataNoFiltro(data: string, filtro: ReclamacaoListFiltro): boolean {
  return (!filtro.de || data >= filtro.de) && (!filtro.ate || data <= filtro.ate);
}
