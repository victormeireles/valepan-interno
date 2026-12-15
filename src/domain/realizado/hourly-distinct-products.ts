import { getBrazilHourFromIso } from '@/lib/utils/date-utils';

export type HourlyProductEntry = {
  quantity: number;
  timestamp?: string;
  produtoId?: string;
};

/** Trocas por hora: produtos que entraram em relação à última hora com produção. */
export function buildHourlyTrocaMap(entries: HourlyProductEntry[]): Map<number, number> {
  const byHour = productsByHour(entries);
  const trocas = new Map<number, number>();
  let anterior: Set<string> | undefined;

  for (const hour of [...byHour.keys()].sort((a, b) => a - b)) {
    const atuais = byHour.get(hour) ?? new Set<string>();
    trocas.set(hour, contarEntradas(atuais, anterior));
    anterior = atuais;
  }

  return trocas;
}

function productsByHour(entries: HourlyProductEntry[]): Map<number, Set<string>> {
  const byHour = new Map<number, Set<string>>();

  for (const entry of entries) {
    if (entry.quantity <= 0 || !entry.produtoId) continue;
    const hour = getBrazilHourFromIso(entry.timestamp);
    if (hour === null) continue;
    const products = byHour.get(hour) ?? new Set<string>();
    products.add(entry.produtoId);
    byHour.set(hour, products);
  }

  return byHour;
}

function contarEntradas(atuais: Set<string>, anterior: Set<string> | undefined): number {
  let entradas = 0;
  for (const produtoId of atuais) {
    if (!anterior?.has(produtoId)) entradas += 1;
  }
  return entradas;
}
