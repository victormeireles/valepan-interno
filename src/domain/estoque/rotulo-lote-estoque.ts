export function rotuloLoteEstoque(
  numeroLote: number,
  dataFabricacao: string,
): string {
  const [ano, mes, dia] = dataFabricacao.slice(0, 10).split('-');
  return `Lote ${numeroLote} · ${dia}/${mes}/${ano}`;
}
