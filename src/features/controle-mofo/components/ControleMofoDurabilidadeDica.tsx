'use client';

import { createPortal } from 'react-dom';

const LARGURA = 240;

type Props = {
  produto: string;
  data: string;
  miolo: string;
  posicao: { top: number; left: number } | null;
};

export function ControleMofoDurabilidadeDica({ produto, data, miolo, posicao }: Props) {
  if (!posicao || typeof document === 'undefined') return null;
  return createPortal(
    <div
      aria-hidden="true"
      style={{ top: posicao.top, left: posicao.left, width: LARGURA }}
      className="pointer-events-none fixed z-[70] rounded-xl border border-stone-200 bg-white px-3 py-2.5 shadow-[0_12px_24px_-6px_rgb(28_25_23/0.18)]"
    >
      <p className="text-sm font-semibold leading-snug text-stone-900">{produto}</p>
      <p className="mt-1 font-mono text-xs tabular-nums text-stone-500">{data}</p>
      <p className="mt-1 text-sm text-stone-700">{miolo}</p>
    </div>,
    document.body,
  );
}

export const DICA_DURABILIDADE = { width: LARGURA, height: 88 };
