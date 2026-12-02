import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';
import { dataFabricacaoFromNumeroLote } from './data-fabricacao-from-numero-lote';

export type LoteResolvido = { dataFabricacao: string; numeroLote: number };
export type ResultadoLoteChave =
  | { status: 'vazio' }
  | { status: 'valido'; lote: LoteResolvido }
  | { status: 'recusado'; motivo: string };

const DATA_ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function ausente(valor: string | null | undefined): boolean {
  return valor == null || valor.trim() === '';
}

export function resolverLoteChave(input: {
  dataFabricacao?: string | null;
  numeroLote?: number | null;
  dataReferencia?: string | null;
}): ResultadoLoteChave {
  const data = ausente(input.dataFabricacao) ? null : input.dataFabricacao!.trim();
  const numero = input.numeroLote == null ? null : input.numeroLote;
  if (!data && numero == null) return { status: 'vazio' };
  if (numero != null && (!Number.isInteger(numero) || numero < 1 || numero > 366)) {
    return { status: 'recusado', motivo: 'Número de lote inválido.' };
  }
  if (data) {
    if (!DATA_ISO_PATTERN.test(data)) {
      return { status: 'recusado', motivo: 'Data de fabricação inválida.' };
    }
    const calculado = loteFromDataFabricacaoEtiqueta(data);
    if (calculado == null) {
      return { status: 'recusado', motivo: 'Data de fabricação inválida.' };
    }
    if (numero != null && numero !== calculado) {
      return { status: 'recusado', motivo: 'Data e número de lote não batem.' };
    }
    return { status: 'valido', lote: { dataFabricacao: data, numeroLote: calculado } };
  }
  try {
    const dataFabricacao = dataFabricacaoFromNumeroLote(numero!, input.dataReferencia ?? '');
    return { status: 'valido', lote: { dataFabricacao, numeroLote: numero! } };
  } catch {
    return { status: 'recusado', motivo: 'Número de lote inválido.' };
  }
}
