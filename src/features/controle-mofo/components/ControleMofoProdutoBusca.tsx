'use client';

import { useState } from 'react';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { ProdutoMofoOpcao } from '@/features/controle-mofo/controle-mofo-tipos';

const LIMITE = 40;

type Props = {
  produtos: ProdutoMofoOpcao[];
  produtoId: string;
  onChange: (produtoId: string) => void;
  campoId?: string;
};

export function ControleMofoProdutoBusca({
  produtos,
  produtoId,
  onChange,
  campoId = 'produto-mofo',
}: Props) {
  const [focado, setFocado] = useState(false);
  const [termo, setTermo] = useState('');
  const selecionado = produtos.find((produto) => produto.id === produtoId) ?? null;
  const consulta = termo.trim().toLocaleLowerCase('pt-BR');
  const filtrados = produtos.filter((produto) => produto.nome.toLocaleLowerCase('pt-BR').includes(consulta));
  const visiveis = filtrados.slice(0, LIMITE);

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={campoId} className="text-sm font-medium text-stone-700">
        Produto <span className="text-danger">*</span>
      </label>
      <input
        id={campoId}
        role="combobox"
        aria-expanded={focado}
        aria-controls={`${campoId}-lista`}
        aria-autocomplete="list"
        autoComplete="off"
        placeholder="Buscar produto"
        value={focado ? termo : (selecionado?.nome ?? '')}
        onFocus={() => {
          setFocado(true);
          setTermo(selecionado?.nome ?? '');
        }}
        onBlur={() => window.setTimeout(() => setFocado(false), 120)}
        onChange={(event) => {
          setTermo(event.target.value);
          if (produtoId) onChange('');
        }}
        className={`${ANEL_FOCO} min-h-11 w-full rounded-[9px] border border-stone-200 bg-white px-3 text-base text-stone-900 shadow-control`}
      />
      {focado ? (
        <ul
          id={`${campoId}-lista`}
          role="listbox"
          className="max-h-60 overflow-auto rounded-xl border border-stone-200 bg-white shadow-control"
        >
          <ListaProdutos
          visiveis={visiveis}
          total={filtrados.length}
          produtoId={produtoId}
          onChange={onChange}
          fechar={() => setFocado(false)}
        />
        </ul>
      ) : null}
    </div>
  );
}

function ListaProdutos({
  visiveis,
  total,
  produtoId,
  onChange,
  fechar,
}: {
  visiveis: ProdutoMofoOpcao[];
  total: number;
  produtoId: string;
  onChange: (produtoId: string) => void;
  fechar: () => void;
}) {
  if (visiveis.length === 0) {
    return <li className="px-3 py-3 text-sm text-stone-500">Nenhum produto encontrado.</li>;
  }
  return (
    <>
      {visiveis.map((produto) => (
        <li key={produto.id} role="option" aria-selected={produto.id === produtoId}>
          <button
            type="button"
            className={`${ANEL_FOCO} min-h-11 w-full px-3 text-left text-sm text-stone-800 hover:bg-amber-50`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onChange(produto.id);
              fechar();
            }}
          >
            {produto.nome}
          </button>
        </li>
      ))}
      {total > visiveis.length ? (
        <li className="px-3 py-2 text-xs text-stone-500">Refine a busca.</li>
      ) : null}
    </>
  );
}
