export function ordensForaDaJanela<T extends { data: string }>(ordens: T[], desde: string, ate: string): T[] {
  return ordens.filter((ordem) => ordem.data < desde || ordem.data >= ate);
}
