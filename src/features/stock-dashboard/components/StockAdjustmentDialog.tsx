'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { Quantidade } from '@/domain/types/inventario';
import { formatQuantidade } from '@/lib/utils/quantidade-formatter';
import {
  erroLinhasContagem,
  type LinhaContagem,
} from '@/domain/estoque/estoque-saldo-lote-calculo';
import { listStockLotesAction } from '@/app/actions/stock-actions';
import { StockCountLines } from './StockCountLines';

interface StockAdjustmentDialogProps {
  isOpen: boolean;
  produto: string;
  estoqueNome: string;
  quantidadeAtual: Quantidade;
  tipoEstoqueId?: string;
  produtoId?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (linhas: LinhaContagem[]) => Promise<void> | void;
}

const quantidadeZerada: Quantidade = {
  caixas: 0,
  pacotes: 0,
  unidades: 0,
  kg: 0,
};

export function StockAdjustmentDialog({
  isOpen,
  produto,
  estoqueNome,
  quantidadeAtual,
  tipoEstoqueId,
  produtoId,
  loading = false,
  onClose,
  onConfirm,
}: StockAdjustmentDialogProps) {
  const [linhas, setLinhas] = useState<LinhaContagem[]>([]);
  const [semLote, setSemLote] = useState<Quantidade>(quantidadeZerada);
  const [loadingLotes, setLoadingLotes] = useState(false);
  const [erroCarregamento, setErroCarregamento] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setLinhas([]);
    setSemLote(quantidadeZerada);
    setMessage(null);
    setLoadingLotes(false);
    setErroCarregamento(false);
    if (!tipoEstoqueId || !produtoId) {
      setErroCarregamento(true);
      setMessage('Não foi possível identificar os lotes deste produto.');
      return;
    }

    setLoadingLotes(true);
    void listStockLotesAction({ tipoEstoqueId, produtoId })
      .then((result) => {
        if (!active) return;
        setLinhas(result.lotes.map((lote) => ({
          dataFabricacao: lote.dataFabricacao,
          quantidade: { ...lote.quantidade },
        })));
        setSemLote(result.semLote);
      })
      .catch(() => {
        if (active) {
          setErroCarregamento(true);
          setMessage('Não foi possível carregar os lotes.');
        }
      })
      .finally(() => {
        if (active) setLoadingLotes(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, produtoId, tipoEstoqueId]);

  if (!isOpen) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await onConfirm(linhas);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível ajustar este estoque agora.',
      );
    }
  };

  const erroFormulario = erroLinhasContagem(linhas);
  const mostrarSemLote = Object.values(semLote).some((valor) => valor !== 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 px-4 py-6"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {message && (
            <div className="rounded-2xl bg-red-50 px-4 py-2 text-sm text-red-700">
              {message}
            </div>
          )}

          <header className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">
              Contagem de estoque
            </p>
            <h2 className="text-xl font-bold text-stone-900">
              {produto}
            </h2>
            <p className="text-sm text-stone-500">
              {estoqueNome} • Atual:{' '}
              <span className="font-semibold text-stone-900">
                {formatQuantidade(quantidadeAtual)}
              </span>
            </p>
          </header>

          <section className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-stone-800">
                Saldo contado por lote
              </h3>
              <p className="text-xs text-stone-500">
                Informe a data de fabricação e a quantidade absoluta.
              </p>
            </div>

            {loadingLotes ? (
              <div className="flex min-h-24 items-center justify-center text-sm text-stone-500">
                Carregando lotes...
              </div>
            ) : (
              <StockCountLines
                linhas={linhas}
                quantidadeSugerida={semLote}
                disabled={loading}
                onChange={setLinhas}
              />
            )}
          </section>

          {mostrarSemLote && (
            <aside className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-900">Sem lote</p>
              <p className="font-mono text-sm tabular-nums text-amber-900">
                {formatQuantidade(semLote)}
              </p>
              <p className="mt-1 text-xs text-amber-800">
                Ao adicionar o lote, essa quantidade vem preenchida para edição. Ao salvar, o que continuar sem data zera.
              </p>
            </aside>
          )}

          {erroFormulario && !loadingLotes && (
            <p role="alert" className="text-sm font-medium text-red-700">
              {erroFormulario}
            </p>
          )}

          <footer className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 w-full rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
              disabled={loading}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-11 w-full rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:opacity-50"
              disabled={
                loading ||
                loadingLotes ||
                erroCarregamento ||
                Boolean(erroFormulario)
              }
            >
              {loading ? 'Salvando...' : 'Salvar contagem'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}

