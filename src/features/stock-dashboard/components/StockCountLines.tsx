'use client';

import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';
import type { LinhaContagem } from '@/domain/estoque/estoque-saldo-lote-calculo';
import type { Quantidade } from '@/domain/types/inventario';

interface StockCountLinesProps {
  linhas: LinhaContagem[];
  quantidadeSugerida?: Quantidade;
  disabled?: boolean;
  onChange: (linhas: LinhaContagem[]) => void;
}

const camposQuantidade: Array<{
  campo: keyof Quantidade;
  rotulo: string;
  passo: number;
}> = [
  { campo: 'caixas', rotulo: 'Caixas', passo: 1 },
  { campo: 'pacotes', rotulo: 'Pacotes', passo: 1 },
  { campo: 'unidades', rotulo: 'Unidades', passo: 1 },
  { campo: 'kg', rotulo: 'Kg', passo: 0.01 },
];

const quantidadeZerada = (): Quantidade => ({
  caixas: 0,
  pacotes: 0,
  unidades: 0,
  kg: 0,
});

function quantidadeDaNovaLinha(
  linhas: LinhaContagem[],
  sugerida?: Quantidade,
): Quantidade {
  if (linhas.length > 0 || !sugerida) return quantidadeZerada();
  const valores = Object.values(sugerida);
  if (valores.some((valor) => valor < 0)) return quantidadeZerada();
  if (valores.every((valor) => valor === 0)) return quantidadeZerada();
  return { ...sugerida };
}

export function StockCountLines({
  linhas,
  quantidadeSugerida,
  disabled = false,
  onChange,
}: StockCountLinesProps) {
  const atualizarLinha = (indice: number, linha: LinhaContagem) => {
    onChange(linhas.map((atual, atualIndice) =>
      atualIndice === indice ? linha : atual));
  };

  const removerLinha = (indice: number) => {
    onChange(linhas.filter((_, atualIndice) => atualIndice !== indice));
  };

  return (
    <div className="space-y-3">
      {linhas.map((linha, indice) => (
        <article
          key={indice}
          className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-3"
        >
          <div className="grid grid-cols-[minmax(0,1fr)_5rem_2.75rem] gap-2">
            <label className="space-y-1 text-xs font-medium text-stone-600">
              <span>Data de fabricação</span>
              <input
                type="date"
                aria-label="Data de fabricação"
                value={linha.dataFabricacao}
                disabled={disabled}
                onChange={(event) => atualizarLinha(indice, {
                  ...linha,
                  dataFabricacao: event.target.value,
                })}
                className="min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 disabled:opacity-60"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-stone-600">
              <span>Lote</span>
              <input
                readOnly
                aria-label="Número do lote"
                value={
                  loteFromDataFabricacaoEtiqueta(linha.dataFabricacao) ?? ''
                }
                className="min-h-11 w-full rounded-xl border border-stone-200 bg-stone-100 px-2 text-center font-mono text-sm tabular-nums text-stone-700"
              />
            </label>

            <button
              type="button"
              aria-label="Remover lote"
              title="Remover lote"
              disabled={disabled}
              onClick={() => removerLinha(indice)}
              className="mt-5 flex min-h-11 min-w-11 items-center justify-center rounded-xl text-stone-500 transition-colors hover:bg-red-50 hover:text-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
            >
              <span className="material-icons" aria-hidden="true">
                delete_outline
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {camposQuantidade.map(({ campo, rotulo, passo }) => (
              <label
                key={campo}
                className="space-y-1 text-xs font-medium text-stone-600"
              >
                <span>{rotulo}</span>
                <input
                  type="number"
                  min={0}
                  step={passo}
                  inputMode={campo === 'kg' ? 'decimal' : 'numeric'}
                  value={linha.quantidade[campo]}
                  disabled={disabled}
                  onChange={(event) => atualizarLinha(indice, {
                    ...linha,
                    quantidade: {
                      ...linha.quantidade,
                      [campo]: Number(event.target.value || 0),
                    },
                  })}
                  className="min-h-11 w-full rounded-xl border border-stone-300 bg-white px-3 font-mono text-sm tabular-nums text-stone-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/30 disabled:opacity-60"
                />
              </label>
            ))}
          </div>
        </article>
      ))}

      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange([
          ...linhas,
          {
            dataFabricacao: '',
            quantidade: quantidadeDaNovaLinha(linhas, quantidadeSugerida),
          },
        ])}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50"
      >
        <span className="material-icons text-lg" aria-hidden="true">
          add
        </span>
        Adicionar lote
      </button>
    </div>
  );
}
