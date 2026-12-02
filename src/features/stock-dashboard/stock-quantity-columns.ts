import type { Quantidade } from '@/domain/types/inventario';
import type { StockQuantityColumns } from './components/ProductStockRow';

export function colunasComSaldoExtra(
  columns: StockQuantityColumns,
  extras: Quantidade[],
): StockQuantityColumns {
  return {
    cx: columns.cx,
    pct: columns.pct,
    un: columns.un || extras.some((quantidade) => quantidade.unidades !== 0),
    kg: columns.kg || extras.some((quantidade) => quantidade.kg !== 0),
  };
}

export function quantidadesIguais(
  quantidadeCarregada: Quantidade,
  quantidadeAtual: Quantidade,
): boolean {
  return (
    quantidadeCarregada.caixas === quantidadeAtual.caixas &&
    quantidadeCarregada.pacotes === quantidadeAtual.pacotes &&
    quantidadeCarregada.unidades === quantidadeAtual.unidades &&
    quantidadeCarregada.kg === quantidadeAtual.kg
  );
}

export function detalheLotesDesatualizado(
  quantidadeCarregada: Quantidade,
  quantidadeAtual: Quantidade,
  revisaoCarregada: number,
  revisaoAtual: number,
): boolean {
  return (
    revisaoCarregada !== revisaoAtual ||
    !quantidadesIguais(quantidadeCarregada, quantidadeAtual)
  );
}
