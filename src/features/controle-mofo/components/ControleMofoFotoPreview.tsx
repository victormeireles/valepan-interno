'use client';

import { createPortal } from 'react-dom';
import { PREVIEW_FOTO_PX } from '@/features/controle-mofo/controle-mofo-foto-preview-posicao';

type Props = {
  url: string;
  posicao: { top: number; left: number } | null;
};

export function ControleMofoFotoPreview({ url, posicao }: Props) {
  if (!posicao || typeof document === 'undefined') return null;
  return createPortal(
    <div
      aria-hidden="true"
      style={{ top: posicao.top, left: posicao.left, width: PREVIEW_FOTO_PX, height: PREVIEW_FOTO_PX }}
      className="pointer-events-none fixed z-[70] overflow-hidden rounded-xl border border-stone-200 bg-white shadow-[0_12px_24px_-6px_rgb(28_25_23/0.18)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" draggable={false} className="h-full w-full object-contain" />
    </div>,
    document.body,
  );
}
