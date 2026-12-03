'use client';

import { useEffect, useId, type ReactNode } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import ModalPortal from '@/components/ui/ModalPortal';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';

type Props = {
  titulo: string;
  onFechar: () => void;
  children: ReactNode;
};

export function ControleMofoDialogo({ titulo, onFechar, children }: Props) {
  const tituloId = useId();

  useEffect(() => {
    const fechar = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFechar();
    };
    window.addEventListener('keydown', fechar);
    return () => window.removeEventListener('keydown', fechar);
  }, [onFechar]);

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-start justify-center bg-stone-900/40 p-4 sm:items-center"
        onMouseDown={onFechar}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={tituloId}
          className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-stone-200 bg-white p-4 shadow-control"
          onMouseDown={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id={tituloId} className="text-lg font-semibold tracking-[-0.015em] text-stone-900">
              {titulo}
            </h2>
            <IconButton icon="close" label="Fechar" size="lg" className={ANEL_FOCO} onClick={onFechar} />
          </div>
          <div className="mt-4">{children}</div>
        </div>
      </div>
    </ModalPortal>
  );
}
