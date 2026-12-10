'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

export type AbaMofo = 'observacao' | 'nao-conforme' | 'encerrados';

const ABAS: AbaMofo[] = ['observacao', 'nao-conforme', 'encerrados'];

export function useAbaMofo(): { aba: AbaMofo; ir: (aba: AbaMofo) => void } {
  const params = useSearchParams();
  const router = useRouter();
  const aba = lerAba(params.get('aba'));

  useEffect(() => {
    if (params.get('aba') !== 'historico') return;
    const next = new URLSearchParams(params.toString());
    next.set('aba', 'nao-conforme');
    router.replace(`/controle-lotes?${next.toString()}`, { scroll: false });
  }, [params, router]);

  const ir = (proxima: AbaMofo) => {
    const next = new URLSearchParams(params.toString());
    if (proxima === 'observacao') next.delete('aba');
    else next.set('aba', proxima);
    const query = next.toString();
    router.replace(query ? `/controle-lotes?${query}` : '/controle-lotes', { scroll: false });
  };

  return { aba, ir };
}

function lerAba(valor: string | null): AbaMofo {
  if (valor === 'historico') return 'nao-conforme';
  if (valor && ABAS.includes(valor as AbaMofo)) return valor as AbaMofo;
  return 'observacao';
}
