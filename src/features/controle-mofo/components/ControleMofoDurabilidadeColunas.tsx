'use client';

import { useEffect, useRef } from 'react';
import type { BarraDurabilidade, ColunaDurabilidade, ResultadoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade-serie';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { ControleMofoDurabilidadeDetalhe } from '@/features/controle-mofo/controle-mofo-durabilidade-detalhe';

const detalhe = new ControleMofoDurabilidadeDetalhe();

const PINTURA: Record<ResultadoDurabilidade, string> = {
  conforme: 'border border-dashed border-stone-400 bg-transparent',
  mofo: 'bg-rose-600',
  aspecto_visual: 'bg-amber-600',
  outro: 'bg-stone-500',
};

type Props = {
  colunas: ColunaDurabilidade[];
  escalaMax: number;
  fixoId: string | null;
  onAlternar: (id: string) => void;
  onHover: (id: string | null) => void;
};

export function ControleMofoDurabilidadeColunas({ colunas, escalaMax, fixoId, onAlternar, onHover }: Props) {
  const rolar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rolar.current;
    if (!el) return;
    const irAoFim = () => {
      el.scrollLeft = el.scrollWidth;
    };
    irAoFim();
    const quadro = requestAnimationFrame(irAoFim);
    return () => cancelAnimationFrame(quadro);
  }, [colunas]);

  return (
    <div className="mt-3 flex gap-2">
      <Eixo escalaMax={escalaMax} />
      <div ref={rolar} className="flex min-w-0 flex-1 items-end gap-1 overflow-x-auto" aria-label="Durabilidade dos últimos 30 dias">
        {colunas.map((coluna) => (
          <Coluna key={coluna.data} coluna={coluna} escalaMax={escalaMax} fixoId={fixoId} onAlternar={onAlternar} onHover={onHover} />
        ))}
      </div>
    </div>
  );
}

function Eixo({ escalaMax }: { escalaMax: number }) {
  return (
    <div className="flex w-10 shrink-0 flex-col gap-1">
      <div className="flex h-40 flex-col justify-between text-right font-mono text-xs tabular-nums text-stone-500">
        <span>{escalaMax}</span>
        <span>0</span>
      </div>
      <span className="text-xs" aria-hidden="true">&nbsp;</span>
    </div>
  );
}

function Coluna({ coluna, escalaMax, fixoId, onAlternar, onHover }: Omit<Props, 'colunas'> & { coluna: ColunaDurabilidade }) {
  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <div className="flex h-40 items-end gap-0.5">
        {coluna.barras.length === 0 ? <span className="w-8" /> : coluna.barras.map((barra) => (
          <Barra key={barra.pacoteId} barra={barra} escalaMax={escalaMax} fixa={fixoId === barra.pacoteId} onAlternar={onAlternar} onHover={onHover} />
        ))}
      </div>
      <span className="font-mono text-xs tabular-nums text-stone-500">{rotuloDia(coluna.data)}</span>
    </div>
  );
}

function Barra({
  barra,
  escalaMax,
  fixa,
  onAlternar,
  onHover,
}: {
  barra: BarraDurabilidade;
  escalaMax: number;
  fixa: boolean;
  onAlternar: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const anel = fixa ? 'ring-2 ring-amber-500 ring-offset-2' : '';
  return (
    <button
      type="button"
      aria-label={detalhe.frase(barra)}
      aria-pressed={fixa}
      className={`${ANEL_FOCO} relative h-40 w-11 ${anel}`}
      onClick={() => onAlternar(barra.pacoteId)}
      onPointerEnter={(evento) => { if (evento.pointerType === 'mouse') onHover(barra.pacoteId); }}
      onPointerLeave={(evento) => { if (evento.pointerType === 'mouse') onHover(null); }}
    >
      <span className={`absolute bottom-0 left-1/2 w-5 -translate-x-1/2 ${PINTURA[barra.resultado]}`} style={{ height: altura(barra.dias, escalaMax) }} />
    </button>
  );
}

function altura(dias: number, escalaMax: number): string {
  if (dias === 0) return '4px';
  return `${(dias / escalaMax) * 100}%`;
}

function rotuloDia(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}
