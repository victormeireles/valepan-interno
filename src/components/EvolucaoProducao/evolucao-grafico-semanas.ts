export function recortarSemanas<T extends { inicio: string }>(
  semanas: T[],
  selecionada: string | null,
  limite: number | null,
): T[] {
  if (limite == null || semanas.length <= limite) return semanas;
  const indice = semanas.findIndex((semana) => semana.inicio === selecionada);
  const alvo = indice < 0 ? semanas.length - 1 : indice;
  const fim = Math.min(semanas.length, Math.max(alvo + 1, limite));
  const inicio = Math.max(0, fim - limite);
  return semanas.slice(inicio, fim);
}
