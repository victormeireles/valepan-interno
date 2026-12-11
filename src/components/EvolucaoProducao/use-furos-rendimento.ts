'use client';

import { useEffect, useRef, useState } from 'react';
import type { FuroRendimento } from '@/domain/evolucao-producao/furo-rendimento';
import type { AbaEvolucao, FiltroEvolucaoLocal } from './evolucao-url';
import { queryApi } from './evolucao-url';

export function useFurosRendimento(aba: AbaEvolucao, filtro: FiltroEvolucaoLocal) {
  const [cache, setCache] = useState<Record<string, FuroRendimento[]>>({});
  const [erros, setErros] = useState<Record<string, string>>({});
  const [tentativa, setTentativa] = useState(0);
  const cacheRef = useRef(cache);
  cacheRef.current = cache;
  const chave = queryApi(filtro);
  const ativo = aba === 'rendimento';

  useEffect(() => {
    if (!ativo || cacheRef.current[chave]) return;
    const controle = new AbortController();
    let vivo = true;
    guardarErro(setErros, chave, null);
    void lerFuros(chave, controle.signal)
      .then((furos) => {
        if (vivo) setCache((atual) => ({ ...atual, [chave]: furos }));
      })
      .catch((error: unknown) => {
        if (!vivo || controle.signal.aborted) return;
        const mensagem = error instanceof Error ? error.message : 'Erro ao ler o rendimento.';
        guardarErro(setErros, chave, mensagem);
      });
    return () => {
      vivo = false;
      controle.abort();
    };
  }, [ativo, chave, tentativa]);

  function repetir() {
    setCache((atual) => {
      const copia = { ...atual };
      delete copia[chave];
      return copia;
    });
    guardarErro(setErros, chave, null);
    setTentativa((valor) => valor + 1);
  }

  return {
    furos: ativo ? (cache[chave] ?? null) : null,
    erro: ativo ? (erros[chave] ?? null) : null,
    repetir,
  };
}

function guardarErro(
  setErros: (valor: (atual: Record<string, string>) => Record<string, string>) => void,
  chave: string,
  mensagem: string | null,
) {
  setErros((atual) => {
    const copia = { ...atual };
    if (mensagem) copia[chave] = mensagem;
    else delete copia[chave];
    return copia;
  });
}

async function lerFuros(chave: string, signal: AbortSignal): Promise<FuroRendimento[]> {
  const resposta = await fetch(`/api/painel/evolucao-producao/rendimento${chave}`, {
    cache: 'no-store',
    signal,
  });
  const corpo = (await resposta.json()) as { furos?: FuroRendimento[]; error?: string };
  if (!resposta.ok) throw new Error(corpo.error ?? 'Erro ao ler o rendimento.');
  return corpo.furos ?? [];
}
