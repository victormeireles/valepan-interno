import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';

const ERRO = 'Número de lote inválido';

export function dataFabricacaoFromNumeroLote(
  numeroLote: number,
  dataReferencia: string,
): string {
  if (!Number.isInteger(numeroLote) || numeroLote < 1 || numeroLote > 366) {
    throw new Error(ERRO);
  }
  const diaReferencia = loteFromDataFabricacaoEtiqueta(dataReferencia);
  const anoReferencia = Number(dataReferencia.slice(0, 4));
  if (diaReferencia == null || !Number.isInteger(anoReferencia)) {
    throw new Error(ERRO);
  }
  const ano = numeroLote > diaReferencia ? anoReferencia - 1 : anoReferencia;
  const data = new Date(Date.UTC(ano, 0, numeroLote));
  const iso = data.toISOString().slice(0, 10);
  if (loteFromDataFabricacaoEtiqueta(iso) !== numeroLote) {
    throw new Error(ERRO);
  }
  return iso;
}
