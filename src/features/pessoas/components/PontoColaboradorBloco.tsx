'use client';

import { useEffect, useState } from 'react';
import { obterPontoColaborador, type PontoFicha } from '@/app/actions/pessoas-ponto-actions';
import { PontoPresencaRotulo } from '@/domain/pessoas/ponto/ponto-presenca-rotulo';

export function PontoColaboradorBloco({ codigo }: { codigo: string }) {
  const [ponto, setPonto] = useState<PontoFicha | null | undefined>(undefined);

  useEffect(() => {
    let vivo = true;
    obterPontoColaborador(codigo)
      .then((resultado) => {
        if (vivo) setPonto(resultado);
      })
      .catch(() => {
        if (vivo) setPonto(null);
      });
    return () => {
      vivo = false;
    };
  }, [codigo]);

  if (ponto === undefined || ponto === null) return null;
  const rotulo = new PontoPresencaRotulo();
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-stone-900">Ponto</h3>
      <p className="text-sm text-stone-700">
        {ponto.status ? rotulo.exibir(ponto.status) : 'Sem status hoje'} · id {ponto.rhidPersonId}
      </p>
      <ul className="font-mono text-sm tabular-nums text-stone-600">
        {ponto.batidas.map((batida) => (
          <li key={batida.batidoEm}>
            {new Intl.DateTimeFormat('pt-BR', {
              timeZone: 'America/Sao_Paulo',
              hour: '2-digit',
              minute: '2-digit',
            }).format(new Date(batida.batidoEm))}{' '}
            · {batida.tipo.replaceAll('_', ' ')}
          </li>
        ))}
      </ul>
    </section>
  );
}
