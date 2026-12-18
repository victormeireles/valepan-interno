'use client';

import { GargaloEtapaCopy } from '@/domain/gargalo-etapa/gargalo-etapa-copy';
import type { GargaloEtapaTela } from '@/domain/gargalo-etapa/gargalo-etapa-types';
import { PainelEtapaTvFilaCopy } from '@/domain/painel-etapa-tv/fila-anterior/painel-etapa-tv-fila-copy';
import { useGargaloEtapa } from '@/hooks/useGargaloEtapa';

function GargaloValor({
  latas,
  legenda,
  alerta = false,
}: {
  latas: number;
  legenda: string;
  alerta?: boolean;
}) {
  return (
    <div
      className={[
        'min-w-0 rounded-lg px-2 py-1.5',
        alerta ? 'bg-warning-bg text-warning-fg' : 'bg-app text-text-strong',
      ].join(' ')}
    >
      <p className="whitespace-nowrap font-mono text-[22px] font-extrabold leading-none tabular-nums">
        {latas.toLocaleString('pt-BR')}
        <span className="ml-1 font-sans text-xs font-medium">lt</span>
      </p>
      <p className="mt-1 text-[11px] leading-tight">{legenda}</p>
    </div>
  );
}

/** Latas paradas agora, seja qual for a data escolhida na tela. */
export default function EtapaGargaloCard({ etapa }: { etapa: GargaloEtapaTela }) {
  const resumo = useGargaloEtapa(etapa);
  if (!resumo) return null;

  const titulo = `${PainelEtapaTvFilaCopy.titulo(resumo.etapa)} · agora`;
  return (
    <div
      role="group"
      aria-label={titulo}
      title={GargaloEtapaCopy.criterio(resumo.etapa, resumo.prazos)}
      className="rounded-xl border border-border-default bg-surface px-3 py-2.5 shadow-control"
    >
      <div className="flex items-center gap-1">
        <span className="material-icons text-[14px] text-accent" aria-hidden="true">
          hourglass_empty
        </span>
        <span className="text-[10px] font-bold uppercase tracking-wide text-text-muted">
          {titulo}
        </span>
      </div>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <GargaloValor
          latas={resumo.esperandoLt}
          legenda={GargaloEtapaCopy.esperando(resumo.etapa)}
        />
        <GargaloValor
          latas={resumo.prontasLt}
          legenda={GargaloEtapaCopy.prontas(resumo.etapa)}
          alerta={resumo.prontasLt > 0}
        />
      </div>
    </div>
  );
}
