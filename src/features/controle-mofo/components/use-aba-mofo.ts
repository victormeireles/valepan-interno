'use client';

import { useRouter, useSearchParams } from 'next/navigation';

export type AbaMofo = 'fila' | 'historico';

export function useAbaMofo(): { aba: AbaMofo; ir: (aba: AbaMofo) => void } {
  const params = useSearchParams();
  const router = useRouter();
  const aba: AbaMofo = params.get('aba') === 'historico' ? 'historico' : 'fila';

  const ir = (proxima: AbaMofo) => {
    const next = new URLSearchParams(params.toString());
    if (proxima === 'fila') next.delete('aba');
    else next.set('aba', proxima);
    const query = next.toString();
    router.replace(query ? `/controle-lotes?${query}` : '/controle-lotes', { scroll: false });
  };

  return { aba, ir };
}
