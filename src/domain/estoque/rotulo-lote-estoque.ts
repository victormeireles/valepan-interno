export function rotuloLoteEstoque(
  numeroLote: number,
  dataFabricacao: string,
): string {
  const [, mes, dia] = dataFabricacao.slice(0, 10).split('-');
  return `${dia}/${mes} - ${numeroLote}`;
}
