'use client';

import { useEffect, useState } from 'react';
import { lerPresencaPaineis } from '@/app/actions/pessoas-ponto-painel-actions';
import type { PresencaEtapaResumo } from '@/domain/pessoas/ponto/ponto-presenca-por-etapa';

const INTERVALO_MS = 30_000;

export function usePresencaPaineis(ativo: boolean): PresencaEtapaResumo[] | null {
  const [linhas, setLinhas] = useState<PresencaEtapaResumo[] | null>(null);

  useEffect(() => {
    if (!ativo) return undefined;
    let vivo = true;
    const carregar = () => {
      void lerPresencaPaineis()
        .then((recebidas) => {
          if (vivo) setLinhas(recebidas);
        })
        .catch(() => undefined);
    };
    carregar();
    const id = window.setInterval(carregar, INTERVALO_MS);
    return () => {
      vivo = false;
      window.clearInterval(id);
    };
  }, [ativo]);

  return ativo ? linhas : null;
}
