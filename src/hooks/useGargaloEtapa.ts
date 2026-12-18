'use client';

import { useCallback, useEffect, useState } from 'react';
import type { GargaloEtapaResumo, GargaloEtapaTela } from '@/domain/gargalo-etapa/gargalo-etapa-types';
import { usePainelAutoRefresh } from '@/hooks/usePainelAutoRefresh';
import { PAINEL_FETCH_INIT } from '@/lib/painel/painel-fetch';

/** Gargalo de agora; não depende da data escolhida na tela. */
export function useGargaloEtapa(etapa: GargaloEtapaTela): GargaloEtapaResumo | null {
  const [resumo, setResumo] = useState<GargaloEtapaResumo | null>(null);

  const carregar = useCallback(async () => {
    try {
      const res = await fetch(`/api/painel/${etapa}/gargalo?_=${Date.now()}`, PAINEL_FETCH_INIT);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setResumo((await res.json()) as GargaloEtapaResumo);
    } catch (error) {
      // Número velho de gargalo engana mais do que a falta dele.
      setResumo(null);
      console.error('Erro ao carregar gargalo da etapa:', error);
    }
  }, [etapa]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  usePainelAutoRefresh(() => {
    void carregar();
  });

  return resumo;
}
