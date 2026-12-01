'use client';

import { useEffect, useState } from 'react';
import { buscarProdutosPerda } from '@/app/actions/producao-perda-actions';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import { TEXTO_PRODUTO_NAO_ENCONTRADO } from './perdas-etapas';
import type { ProdutoSelecionado } from './perda-formulario-estado';

type PerdaProdutoBuscaProps = {
  etapa: ProducaoPerdaEtapa;
  produto: ProdutoSelecionado | null;
  onSelecionar: (produto: ProdutoSelecionado | null) => void;
};

const ATRASO_BUSCA_MS = 250;

type ResultadoBusca = { termo: string; produtos: ProdutoSelecionado[] };

export default function PerdaProdutoBusca({ etapa, produto, onSelecionar }: PerdaProdutoBuscaProps) {
  const [termo, setTermo] = useState('');
  const [resultado, setResultado] = useState<ResultadoBusca | null>(null);
  const termoLimpo = termo.trim();

  useEffect(() => {
    if (termoLimpo === '') return;
    let cancelado = false;
    const temporizador = setTimeout(async () => {
      try {
        const produtos = await buscarProdutosPerda(etapa, termoLimpo);
        if (!cancelado) setResultado({ termo: termoLimpo, produtos });
      } catch {
        if (!cancelado) setResultado({ termo: termoLimpo, produtos: [] });
      }
    }, ATRASO_BUSCA_MS);
    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [etapa, termoLimpo]);

  const resultadoAtual = termoLimpo !== '' && resultado?.termo === termoLimpo ? resultado : null;

  if (produto) {
    return (
      <div className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-3">
        <span className="min-w-0 truncate text-sm text-stone-900">{produto.nome}</span>
        <button
          type="button"
          onClick={() => onSelecionar(null)}
          className="min-h-11 shrink-0 px-2 text-sm font-medium text-amber-700 hover:text-amber-800"
        >
          Trocar
        </button>
      </div>
    );
  }

  return (
    <div>
      <input
        type="search"
        value={termo}
        onChange={(evento) => setTermo(evento.target.value)}
        placeholder="Buscar produto"
        aria-label="Buscar produto"
        className="min-h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2"
      />
      {resultadoAtual && resultadoAtual.produtos.length === 0 && (
        <p className="mt-2 text-sm text-stone-500">{TEXTO_PRODUTO_NAO_ENCONTRADO}</p>
      )}
      {resultadoAtual && resultadoAtual.produtos.length > 0 && (
        <ul className="mt-2 max-h-48 overflow-y-auto rounded-xl border border-stone-200 bg-white">
          {resultadoAtual.produtos.map((opcao) => (
            <li key={opcao.id} className="border-b border-stone-100 last:border-b-0">
              <button
                type="button"
                onClick={() => onSelecionar(opcao)}
                className="min-h-11 w-full px-3 text-left text-sm text-stone-800 hover:bg-amber-50"
              >
                {opcao.nome}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
