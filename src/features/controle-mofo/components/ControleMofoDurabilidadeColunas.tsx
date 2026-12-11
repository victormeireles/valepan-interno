'use client';

import { useEffect, useRef, type FocusEvent, type MouseEvent, type PointerEvent } from 'react';
import type { BarraDurabilidade, ColunaDurabilidade, ResultadoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade-serie';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { ControleMofoDurabilidadeDetalhe } from '@/features/controle-mofo/controle-mofo-durabilidade-detalhe';

const detalhe = new ControleMofoDurabilidadeDetalhe();

const PINTURA: Record<ResultadoDurabilidade, string> = {
  conforme: 'border border-dashed border-stone-500 bg-transparent',
  mofo: 'bg-rose-600',
  aspecto_visual: 'bg-amber-600',
  outro: 'bg-stone-500',
};

type Props = {
  colunas: ColunaDurabilidade[];
  escalaMax: number;
  fixoId: string | null;
  onAlternar: (id: string, elemento: HTMLElement) => void;
  onHover: (id: string | null, elemento: HTMLElement | null) => void;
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
      <div ref={rolar} className="flex min-w-0 flex-1 items-end gap-3 overflow-x-auto" aria-label="Durabilidade dos últimos 30 dias">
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
      <div className="flex items-end gap-0.5">
        {coluna.barras.map((barra) => (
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
  onAlternar: (id: string, elemento: HTMLElement) => void;
  onHover: (id: string | null, elemento: HTMLElement | null) => void;
}) {
  const ponteiro = useRef('mouse');
  const anel = fixa ? 'ring-2 ring-amber-500 ring-offset-2' : '';
  return (
    <button
      type="button"
      data-durabilidade-barra=""
      aria-label={detalhe.frase(barra)}
      aria-pressed={fixa}
      className={`${ANEL_FOCO} relative h-40 w-6 touch-manipulation ${anel}`}
      {...eventosBarra(ponteiro, barra.pacoteId, onAlternar, onHover)}
    >
      <span className={`absolute bottom-0 left-0 w-full ${PINTURA[barra.resultado]}`} style={{ height: alturaPx(barra.dias, escalaMax) }} />
      <RotuloBarra barra={barra} escalaMax={escalaMax} />
    </button>
  );
}

function eventosBarra(
  ponteiro: { current: string },
  id: string,
  onAlternar: (id: string, elemento: HTMLElement) => void,
  onHover: (id: string | null, elemento: HTMLElement | null) => void,
) {
  return {
    onPointerDown(evento: PointerEvent<HTMLButtonElement>) {
      ponteiro.current = evento.pointerType;
    },
    onPointerEnter(evento: PointerEvent<HTMLButtonElement>) {
      if (evento.pointerType !== 'mouse') return;
      onHover(id, evento.currentTarget);
    },
    onPointerLeave(evento: PointerEvent<HTMLButtonElement>) {
      if (evento.pointerType !== 'mouse') return;
      onHover(null, null);
    },
    onFocus(evento: FocusEvent<HTMLButtonElement>) {
      if (!evento.currentTarget.matches(':focus-visible')) return;
      onHover(id, evento.currentTarget);
    },
    onBlur() {
      onHover(null, null);
    },
    onClick(evento: MouseEvent<HTMLButtonElement>) {
      if (ponteiro.current === 'mouse') return;
      onAlternar(id, evento.currentTarget);
    },
  };
}

function RotuloBarra({ barra, escalaMax }: { barra: BarraDurabilidade; escalaMax: number }) {
  const texto = rotuloDias(barra);
  if (!texto) return null;
  const px = alturaPx(barra.dias, escalaMax);
  const dentro = px + 14 > 160;
  const cor = dentro && barra.resultado !== 'aspecto_visual' ? 'text-white' : 'text-stone-800';
  return (
    <span
      aria-hidden="true"
      className={`absolute left-1/2 -translate-x-1/2 font-mono text-xs leading-none tabular-nums ${cor}`}
      style={{ bottom: dentro ? px - 14 : px + 2 }}
    >
      {texto}
    </span>
  );
}

function rotuloDias(barra: BarraDurabilidade): string {
  if (barra.resultado === 'conforme') return '';
  return String(barra.dias);
}

function alturaPx(dias: number, escalaMax: number): number {
  if (dias === 0) return 4;
  return Math.round((dias / escalaMax) * 160);
}

function rotuloDia(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}
