export function mesmaDataFabricacaoSaida(
  gravada: string | null | undefined,
  buscada: string | null,
): boolean {
  return (gravada ?? null) === buscada;
}
