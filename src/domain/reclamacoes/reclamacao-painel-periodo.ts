import { addDaysIso } from '@/domain/insumos/insumo-compra-data-offset';
import type { ReclamacaoBaseData, ReclamacaoPeriodo } from './reclamacao-painel-types';

const SEMANAS_PADRAO = 26;
const SEMANAS_MAXIMO = 53;

export function inicioDaSemana(iso: string): string {
  const diaDaSemana = new Date(`${iso}T12:00:00Z`).getUTCDay();
  return addDaysIso(iso, -((diaDaSemana + 6) % 7));
}

/** Sempre pelo menos 26 semanas, para a evolução não encolher com o filtro da lista. */
export function periodoDoPainel(
  { de, ate }: { de: string | null; ate: string | null },
  hoje: string,
): ReclamacaoPeriodo {
  const fim = ate && ate < hoje ? ate : hoje;
  const semanaFinal = inicioDaSemana(fim);
  const limite = addDaysIso(semanaFinal, -7 * (SEMANAS_MAXIMO - 1));
  const padrao = addDaysIso(semanaFinal, -7 * (SEMANAS_PADRAO - 1));
  const inicio = de && de < padrao ? de : padrao;
  return { inicio: inicio < limite ? limite : inicio, fim };
}

export function semanasDoPeriodo({ inicio, fim }: ReclamacaoPeriodo): string[] {
  const semanas: string[] = [];
  for (let s = inicioDaSemana(inicio); s <= fim; s = addDaysIso(s, 7)) semanas.push(s);
  return semanas;
}

export function dataDaBase(
  item: { dataFabricacao: string; dataProblema: string },
  base: ReclamacaoBaseData,
): string {
  return (base === 'fabricacao' ? item.dataFabricacao : item.dataProblema).slice(0, 10);
}

export function dentroDoPeriodo(data: string, { inicio, fim }: ReclamacaoPeriodo): boolean {
  return data >= inicio && data <= fim;
}
