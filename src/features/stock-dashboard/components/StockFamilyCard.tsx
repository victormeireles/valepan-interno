'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { StockFamilyGroup } from '../types';
import type { StockCardSelection } from '../types';
import type { Quantidade } from '@/domain/types/inventario';
import { extractProductVariationLabel } from '@/domain/estoque/stock-grouping';
import { listStockLotesAction } from '@/app/actions/stock-actions';
import {
  colunasComSaldoExtra,
  detalheLotesDesatualizado,
} from '../stock-quantity-columns';
import {
  ProductStockRow,
  resolveStockQuantityColumns,
  getStockRowGridStyle,
} from './ProductStockRow';
import { StockLoteBreakdown } from './StockLoteBreakdown';

type StockLotesResult = Awaited<ReturnType<typeof listStockLotesAction>>;

type StockLotesState = {
  productKey: string;
  quantidadeProduto: Quantidade;
  revisaoProduto: number;
  loading: boolean;
  result?: StockLotesResult;
  error?: boolean;
};

const quantidadeZerada = { caixas: 0, pacotes: 0, unidades: 0, kg: 0 };

interface StockFamilyCardProps {
  familia: StockFamilyGroup;
  estoqueNome: string;
  lotesRevisions: Record<string, number>;
  filterTerm?: string;
  onAdjustStock: (data: StockCardSelection) => void;
  onRegisterOutflow: (data: StockCardSelection) => void;
  onViewHistory: (data: StockCardSelection) => void;
}

export const StockFamilyCard: React.FC<StockFamilyCardProps> = ({
  familia,
  estoqueNome,
  lotesRevisions,
  filterTerm = '',
  onAdjustStock,
  onRegisterOutflow,
  onViewHistory,
}) => {
  const [expandedProductKey, setExpandedProductKey] = useState<string | null>(
    null,
  );
  const [lotesState, setLotesState] = useState<StockLotesState | null>(null);
  const requestSequence = useRef(0);
  const searchTerm = filterTerm.trim().toLowerCase();
  const produtoMatches = (nome: string) =>
    !searchTerm ||
    nome.toLowerCase().includes(searchTerm) ||
    familia.familiaNome.toLowerCase().includes(searchTerm);

  const baseColumns = useMemo(
    () => resolveStockQuantityColumns(familia.produtos),
    [familia.produtos],
  );

  const columns = useMemo(() => {
    const saldoExtra =
      lotesState?.productKey === expandedProductKey && lotesState.result
        ? [lotesState.result.semLote]
        : [];
    return colunasComSaldoExtra(baseColumns, saldoExtra);
  }, [baseColumns, expandedProductKey, lotesState]);

  const gridStyle = useMemo(
    () => getStockRowGridStyle(columns),
    [columns],
  );

  const carregarLotes = async (
    productKey: string,
    quantidadeProduto: Quantidade,
    revisaoProduto: number,
    tipoEstoqueId?: string,
    produtoId?: string,
  ) => {
    const requestId = ++requestSequence.current;
    setLotesState({
      productKey,
      quantidadeProduto,
      revisaoProduto,
      loading: true,
    });
    if (!tipoEstoqueId || !produtoId) {
      setLotesState({
        productKey,
        quantidadeProduto,
        revisaoProduto,
        loading: false,
        error: true,
      });
      return;
    }
    try {
      const result = await listStockLotesAction({ tipoEstoqueId, produtoId });
      if (requestId === requestSequence.current) {
        setLotesState({
          productKey,
          quantidadeProduto,
          revisaoProduto,
          loading: false,
          result,
        });
      }
    } catch {
      if (requestId === requestSequence.current) {
        setLotesState({
          productKey,
          quantidadeProduto,
          revisaoProduto,
          loading: false,
          error: true,
        });
      }
    }
  };

  const toggleProduct = (
    productKey: string,
    quantidadeProduto: Quantidade,
    tipoEstoqueId?: string,
    produtoId?: string,
  ) => {
    if (expandedProductKey === productKey) {
      requestSequence.current += 1;
      setExpandedProductKey(null);
      return;
    }
    setExpandedProductKey(productKey);
    void carregarLotes(
      productKey,
      quantidadeProduto,
      lotesRevisions[productKey] ?? 0,
      tipoEstoqueId,
      produtoId,
    );
  };

  useEffect(() => {
    if (!expandedProductKey || !lotesState) return;
    const produtoExpandido = familia.produtos.find(
      (produto) =>
        (produto.produtoId ?? produto.produto) === expandedProductKey,
    );
    if (
      produtoExpandido &&
      detalheLotesDesatualizado(
        lotesState.quantidadeProduto,
        produtoExpandido.quantidade,
        lotesState.revisaoProduto,
        lotesRevisions[expandedProductKey] ?? 0,
      )
    ) {
      requestSequence.current += 1;
      setExpandedProductKey(null);
      setLotesState(null);
    }
  }, [expandedProductKey, familia.produtos, lotesRevisions, lotesState]);

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm has-[[data-menu-open=true]]:relative has-[[data-menu-open=true]]:z-30">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
        {familia.familiaImagemUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={familia.familiaImagemUrl}
            alt={familia.familiaNome}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 grid place-items-center text-stone-300"
            style={{
              background:
                'radial-gradient(120% 100% at 50% 0%, var(--stone-50, #fafaf9), var(--stone-100, #f5f5f4))',
            }}
          >
            <span className="material-icons text-[3.25rem]" aria-hidden="true">
              bakery_dining
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
        <div className="flex items-center gap-2">
          <h3 className="min-w-0 flex-1 text-base font-bold leading-snug text-stone-900">
            {familia.familiaNome}
          </h3>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-stone-500">
            {familia.produtos.length} var.
          </span>
        </div>

        <div className="flex-1 overflow-visible rounded-xl border border-stone-100">
          <div
            className="grid items-center gap-x-2 rounded-t-xl border-b border-stone-100 bg-stone-50 px-3 py-1.5 sm:px-4"
            style={gridStyle}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
              Var.
            </span>
            {columns.cx && (
              <span className="text-right text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                Cx
              </span>
            )}
            {columns.pct && (
              <span className="text-right text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                Pct
              </span>
            )}
            {columns.un && (
              <span className="text-right text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                Un
              </span>
            )}
            {columns.kg && (
              <span className="text-right text-[10px] font-semibold uppercase tracking-wide text-stone-500">
                Kg
              </span>
            )}
            <span className="sr-only">Lotes</span>
            <span className="sr-only">Ações</span>
          </div>

          <ul className="divide-y divide-stone-100">
            {familia.produtos.map((item) => {
              const variacao = extractProductVariationLabel(
                item.produto,
                familia.familiaNome,
              );
              const productKey = item.produtoId ?? item.produto;
              const expanded = expandedProductKey === productKey;
              const currentLotesState =
                lotesState?.productKey === productKey ? lotesState : null;

              return (
                <li key={item.produto}>
                  <ProductStockRow
                    label={variacao}
                    produto={item.produto}
                    quantidade={item.quantidade}
                    columns={columns}
                    gridStyle={gridStyle}
                    highlighted={produtoMatches(item.produto)}
                    expanded={expanded}
                    onToggleExpand={() =>
                      toggleProduct(
                        productKey,
                        item.quantidade,
                        item.tipoEstoqueId,
                        item.produtoId,
                      )
                    }
                    onAdjust={() =>
                      onAdjustStock({
                        estoqueNome,
                        produto: item.produto,
                        quantidade: item.quantidade,
                        tipoEstoqueId: item.tipoEstoqueId,
                        produtoId: item.produtoId,
                      })
                    }
                    onOutflow={() =>
                      onRegisterOutflow({
                        estoqueNome,
                        produto: item.produto,
                        quantidade: item.quantidade,
                        tipoEstoqueId: item.tipoEstoqueId,
                        produtoId: item.produtoId,
                      })
                    }
                    onHistory={() =>
                      onViewHistory({
                        estoqueNome,
                        produto: item.produto,
                        quantidade: item.quantidade,
                        tipoEstoqueId: item.tipoEstoqueId,
                        produtoId: item.produtoId,
                      })
                    }
                  />
                  {expanded && (
                    <StockLoteBreakdown
                      lotes={currentLotesState?.result?.lotes ?? []}
                      semLote={
                        currentLotesState?.result?.semLote ?? quantidadeZerada
                      }
                      columns={columns}
                      gridStyle={gridStyle}
                      loading={currentLotesState?.loading ?? false}
                      error={currentLotesState?.error ?? false}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </article>
  );
};
