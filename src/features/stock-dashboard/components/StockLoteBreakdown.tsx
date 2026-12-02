import type { CSSProperties } from 'react';
import type { EstoqueSaldoLote } from '@/data/estoque/EstoqueSaldoLoteRepository';
import { rotuloLoteEstoque } from '@/domain/estoque/rotulo-lote-estoque';
import type { Quantidade } from '@/domain/types/inventario';
import type { StockQuantityColumns } from './ProductStockRow';

interface StockLoteBreakdownProps {
  lotes: EstoqueSaldoLote[];
  semLote: Quantidade;
  columns: StockQuantityColumns;
  gridStyle: CSSProperties;
  loading?: boolean;
  error?: boolean;
}

export function StockLoteBreakdown({
  lotes,
  semLote,
  columns,
  gridStyle,
  loading = false,
  error = false,
}: StockLoteBreakdownProps) {
  if (loading) return <StatusRow texto="Carregando lotes" />;
  if (error) return <StatusRow texto="Não foi possível carregar os lotes" />;

  const linhas = lotes.filter((lote) => temQuantidade(lote.quantidade));
  const mostrarSemLote = temQuantidade(semLote);

  return (
    <div className="border-t border-stone-100 bg-stone-50/70">
      {linhas.map((lote) => (
        <LoteRow
          key={`${lote.numeroLote}-${lote.dataFabricacao}`}
          rotulo={rotuloLoteEstoque(lote.numeroLote, lote.dataFabricacao)}
          quantidade={lote.quantidade}
          columns={columns}
          gridStyle={gridStyle}
        />
      ))}
      {mostrarSemLote && (
        <LoteRow
          rotulo="Sem lote"
          quantidade={semLote}
          columns={columns}
          gridStyle={gridStyle}
        />
      )}
    </div>
  );
}

function LoteRow({
  rotulo,
  quantidade,
  columns,
  gridStyle,
}: {
  rotulo: string;
  quantidade: Quantidade;
  columns: StockQuantityColumns;
  gridStyle: CSSProperties;
}) {
  return (
    <div
      className="grid min-h-11 items-center gap-x-2 border-b border-stone-100 px-3 py-1.5 last:border-b-0 sm:px-4"
      style={gridStyle}
    >
      <span className="min-w-0 truncate pl-3 text-xs font-medium text-stone-600">
        {rotulo}
      </span>
      {columns.cx && <Quantity value={quantidade.caixas} />}
      {columns.pct && <Quantity value={quantidade.pacotes} />}
      {columns.un && <Quantity value={quantidade.unidades} />}
      {columns.kg && <Quantity value={quantidade.kg} decimals={2} />}
      <span aria-hidden="true" />
      <span aria-hidden="true" />
    </div>
  );
}

function Quantity({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const display = value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return (
    <span
      className={`text-right font-mono text-xs tabular-nums ${
        value < 0 ? 'font-semibold text-red-600' : 'text-stone-700'
      }`}
    >
      {value === 0 ? '—' : display}
    </span>
  );
}

function StatusRow({ texto }: { texto: string }) {
  return (
    <div className="min-h-11 border-t border-stone-100 bg-stone-50/70 px-6 py-3 text-xs text-stone-500">
      {texto}
    </div>
  );
}

function temQuantidade(quantidade: Quantidade): boolean {
  return Object.values(quantidade).some((valor) => valor !== 0);
}
