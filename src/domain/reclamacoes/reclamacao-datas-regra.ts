const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ANO_MINIMO = '2020';

export const FABRICACAO_AUSENTE = 'Informe a data de fabricação.';
export const PROBLEMA_AUSENTE = 'Informe a data do problema.';
export const FABRICACAO_ANO_INVALIDO = 'Confira o ano da data de fabricação.';
export const PROBLEMA_ANO_INVALIDO = 'Confira o ano da data do problema.';
export const FABRICACAO_FUTURA = 'A data de fabricação não pode ser futura.';
export const PROBLEMA_FUTURO = 'A data do problema não pode ser futura.';
export const PROBLEMA_ANTES_DA_FABRICACAO =
  'A data do problema não pode ser antes da fabricação.';

export type ReclamacaoDatas = { dataFabricacao: string; dataProblema: string };

export function validarReclamacaoDatas(
  { dataFabricacao, dataProblema }: ReclamacaoDatas,
  hoje: string,
): string | null {
  if (!ISO_DATE.test(dataFabricacao)) return FABRICACAO_AUSENTE;
  if (!ISO_DATE.test(dataProblema)) return PROBLEMA_AUSENTE;
  if (dataFabricacao < ANO_MINIMO) return FABRICACAO_ANO_INVALIDO;
  if (dataProblema < ANO_MINIMO) return PROBLEMA_ANO_INVALIDO;
  if (dataFabricacao > hoje) return FABRICACAO_FUTURA;
  if (dataProblema > hoje) return PROBLEMA_FUTURO;
  if (dataProblema < dataFabricacao) return PROBLEMA_ANTES_DA_FABRICACAO;
  return null;
}
