'use client';

import { useRouter } from 'next/navigation';
import type { AvisoMofo } from '@/features/controle-mofo/controle-mofo-tipos';

export function useResultadoMofo(onAviso: AvisoMofo) {
  const router = useRouter();

  return (sucesso: boolean, texto: string) => {
    onAviso(sucesso ? 'success' : 'error', texto);
    if (sucesso) router.refresh();
  };
}
