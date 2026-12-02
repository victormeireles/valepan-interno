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
