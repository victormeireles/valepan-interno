'use client';

import { GargaloEtapaCopy } from '@/domain/gargalo-etapa/gargalo-etapa-copy';
import type { GargaloEtapaId } from '@/domain/gargalo-etapa/gargalo-etapa-types';
import { usePainelEtapaTvGargalo } from './usePainelEtapaTvGargalo';

function GargaloNumero({
  latas,
  legenda,
  className,
}: {
  latas: number;
  legenda: string;
  className: string;
}) {
  return (
    <div className={`min-w-0 rounded-lg border px-3 py-2 ${className}`}>
      <p className="font-mono text-2xl font-bold leading-none tabular-nums">
        {latas.toLocaleString('pt-BR')} LT
      </p>
      <p className="mt-1 text-sm">{legenda}</p>
    </div>
  );
}

export default function PainelEtapaTvGargalo({ etapa }: { etapa: GargaloEtapaId }) {
  const resumo = usePainelEtapaTvGargalo(etapa);
  if (!resumo) return null;

  const neutro = 'border-border-default bg-app text-text-strong';
  const alerta = 'border-warning-border bg-warning-bg text-warning-fg';
  return (
    <div
      className="grid shrink-0 grid-cols-2 gap-2"
      title={GargaloEtapaCopy.criterio(etapa, resumo.prazos)}
    >
      <GargaloNumero
        latas={resumo.esperandoLt}
        legenda={GargaloEtapaCopy.esperando(etapa)}
        className={neutro}
      />
      <GargaloNumero
        latas={resumo.prontasLt}
        legenda={GargaloEtapaCopy.prontas(etapa)}
        className={resumo.prontasLt > 0 ? alerta : neutro}
      />
    </div>
  );
}
