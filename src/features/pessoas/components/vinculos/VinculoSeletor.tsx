'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/Input';
import type { PessoaDoPonto } from '@/lib/services/pessoas-ponto-vinculos-consulta';
import { VinculoBusca } from './vinculo-busca';
import { PontoNome } from './VinculoLinha';

type Props = {
  livres: PessoaDoPonto[];
  nome: string;
  ocupado: boolean;
  onEscolher: (ponto: PessoaDoPonto) => void;
};

const LIMITE = 8;
const busca = new VinculoBusca();

/** Escolha manual entre as pessoas do RHiD ainda sem vínculo. Ativas primeiro. */
export function VinculoSeletor({ livres, nome, ocupado, onEscolher }: Props) {
  const [termo, setTermo] = useState('');
  const achados = busca.filtrar(livres, termo, (ponto) => `${ponto.nome} ${ponto.departamento ?? ''}`);
  const sobra = achados.length - LIMITE;
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-stone-50 p-3">
      <Input
        type="search"
        icon="search"
        autoFocus
        placeholder="Nome no ponto"
        aria-label={`Buscar ${nome} no ponto`}
        value={termo}
        onChange={(event) => setTermo(event.target.value)}
      />
      {achados.length === 0 ? (
        <p className="px-1 text-sm text-text-muted">Ninguém com esse nome sem vínculo no ponto.</p>
      ) : (
        <ul className="flex flex-col">
          {achados.slice(0, LIMITE).map((ponto) => (
            <li key={ponto.rhidPersonId}>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => onEscolher(ponto)}
                className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 text-left text-sm text-text-muted hover:bg-amber-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-60"
              >
                <span className="min-w-0">
                  <PontoNome ponto={ponto} />
                </span>
                <span className="shrink-0 font-medium text-amber-800">Vincular</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {sobra > 0 ? (
        <p className="px-1 text-xs text-text-muted">Mais {sobra.toLocaleString('pt-BR')}. Digite o nome para encontrar.</p>
      ) : null}
    </div>
  );
}
