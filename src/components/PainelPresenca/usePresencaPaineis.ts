'use client';

import { useEffect, useState } from 'react';
import { lerPresencaPaineis } from '@/app/actions/pessoas-ponto-painel-actions';
import type { PontoEtapaPainel } from '@/domain/pessoas/ponto/ponto-etapa-setor';
import type { PresencaEtapaResumo } from '@/domain/pessoas/ponto/ponto-presenca-por-etapa';
import { getTodayISOInBrazilTimezone } from '@/lib/utils/date-utils';

const INTERVALO_MS = 30_000;

export function usePresencaEtapa(
  etapa: PontoEtapaPainel | undefined,
  selectedDate: string,
): PresencaEtapaResumo | null {
  const ativo = Boolean(etapa) && selectedDate === getTodayISOInBrazilTimezone();
  const linhas = usePresencaPaineis(ativo);
  if (!etapa) return null;
  return linhas?.find((item) => item.etapa === etapa) ?? null;
}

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
