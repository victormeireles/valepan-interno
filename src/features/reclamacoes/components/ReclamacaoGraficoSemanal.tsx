'use client';

import { useState } from 'react';
import type {
  PainelSemana,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import ReclamacaoGraficoColuna from '@/features/reclamacoes/components/ReclamacaoGraficoColuna';
import ReclamacaoGraficoDica from '@/features/reclamacoes/components/ReclamacaoGraficoDica';
import {
  COR_OUTROS,
  COR_PRINCIPAL,
  formatarCaixas,
  topoDoEixo,
} from '@/features/reclamacoes/reclamacao-painel-format';

const ROTULOS_NO_EIXO = 7;

type Props = {
  semanas: PainelSemana[];
  principal: string | null;
  recorte: ReclamacaoPeriodo | null;
  onRecorte: (recorte: ReclamacaoPeriodo | null) => void;
};

function Legenda({ principal, temAberta }: { principal: string | null; temAberta: boolean }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
      {principal ? (
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COR_PRINCIPAL }} />
          {principal}
        </li>
      ) : null}
      <li className="flex items-center gap-1.5">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COR_OUTROS }} />
        Outros tipos
      </li>
      {temAberta ? (
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 bg-stone-200" />
          Ainda pode subir
        </li>
      ) : null}
    </ul>
  );
}

function Grade({ topo }: { topo: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-6 top-0">
      {[1, 0.75, 0.5, 0.25, 0].map((fracao) => (
        <div
          key={fracao}
          className="absolute inset-x-0 flex -translate-y-1/2 items-center gap-2"
          style={{ top: `${(1 - fracao) * 100}%` }}
        >
          <span className="w-8 text-right font-mono text-[10px] tabular-nums text-text-muted">
            {formatarCaixas(topo * fracao)}
          </span>
          <span className={`h-px flex-1 ${fracao === 0 ? 'bg-stone-300' : 'bg-stone-100'}`} />
        </div>
      ))}
    </div>
  );
}

export default function ReclamacaoGraficoSemanal({
  semanas,
  principal,
  recorte,
  onRecorte,
}: Props) {
  const [apontada, setApontada] = useState<string | null>(null);
  const topo = topoDoEixo(Math.max(0, ...semanas.map((semana) => semana.caixas)));
  const indice = semanas.findIndex((semana) => semana.inicio === apontada);
  const intervaloRotulo = Math.ceil(semanas.length / ROTULOS_NO_EIXO);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-text-strong">
          Caixas reclamadas por semana
        </h2>
        <Legenda principal={principal} temAberta={semanas.some((s) => s.aberta)} />
      </div>
      <div className="relative h-60">
        <Grade topo={topo} />
        <div className="absolute inset-y-0 left-10 right-0 flex">
          {semanas.map((semana, i) => (
            <ReclamacaoGraficoColuna
              key={semana.inicio}
              semana={semana}
              topo={topo}
              comRotulo={(semanas.length - 1 - i) % intervaloRotulo === 0}
              ativa={recorte?.inicio === semana.inicio && recorte.fim === semana.fim}
              onApontar={setApontada}
              onRecorte={onRecorte}
            />
          ))}
          {indice >= 0 ? (
            <ReclamacaoGraficoDica
              semana={semanas[indice]}
              posicao={(indice + 0.5) / semanas.length}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
