'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import {
  indiceFotoPacote,
  type FotoPacoteVista,
} from '@/features/controle-mofo/controle-mofo-fotos-pacote';

type FotoComUrl = FotoPacoteVista & { url: string };

type Props = {
  fotos: FotoComUrl[];
  inicial: number;
  onFechar: () => void;
};

export function ControleMofoFotoAmpliada({ fotos, inicial, onFechar }: Props) {
  const [indice, setIndice] = useState(inicial);
  useTecladoFoto(fotos.length, onFechar, setIndice);
  const foto = fotos[indice] ?? fotos[0];
  if (!foto) return null;

  return (
    <ModalPortal>
      <PainelFoto
        foto={foto}
        indice={indice}
        total={fotos.length}
        onFechar={onFechar}
        onIr={(passo) => setIndice((atual) => indiceFotoPacote(atual, fotos.length, passo))}
      />
    </ModalPortal>
  );
}

function useTecladoFoto(
  total: number,
  onFechar: () => void,
  setIndice: Dispatch<SetStateAction<number>>,
) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onFechar();
      if (total < 2) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const passo = event.key === 'ArrowLeft' ? -1 : 1;
      setIndice((atual) => indiceFotoPacote(atual, total, passo));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [total, onFechar, setIndice]);
}

function PainelFoto({
  foto,
  indice,
  total,
  onFechar,
  onIr,
}: {
  foto: FotoComUrl;
  indice: number;
  total: number;
  onFechar: () => void;
  onIr: (passo: -1 | 1) => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={foto.rotulo}
      className="fixed inset-0 z-[80] bg-stone-900/80"
      onClick={onFechar}
    >
      <div className="absolute right-3 top-3 z-10">
        <BotaoFoto icon="close" label="Fechar foto" onClick={onFechar} />
      </div>
      <div className="flex h-full items-center justify-center gap-2 px-3 sm:gap-4 sm:px-8">
        {total > 1 ? <BotaoFoto icon="chevron_left" label="Foto anterior" onClick={() => onIr(-1)} /> : null}
        <FiguraFoto foto={foto} indice={indice} total={total} />
        {total > 1 ? <BotaoFoto icon="chevron_right" label="Próxima foto" onClick={() => onIr(1)} /> : null}
      </div>
    </div>
  );
}

function FiguraFoto({ foto, indice, total }: { foto: FotoComUrl; indice: number; total: number }) {
  return (
    <figure
      className="flex max-w-[min(100%,calc(100vw-8.5rem))] flex-col items-center gap-3 sm:max-w-[min(52rem,calc(100vw-11rem))]"
      onClick={(event) => event.stopPropagation()}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={foto.url} alt={foto.rotulo} className="max-h-[72dvh] w-full rounded-xl object-contain" />
      <figcaption className="rounded-full bg-[rgb(28_25_23/0.72)] px-3 py-1 text-sm text-stone-50 ring-1 ring-white/15">
        {foto.rotulo}
        {total > 1 ? <span className="ml-2 font-mono tabular-nums">{indice + 1}/{total}</span> : null}
      </figcaption>
    </figure>
  );
}

function BotaoFoto({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[rgb(28_25_23/0.72)] text-stone-50 ring-1 ring-white/15 transition-[background-color] duration-150 hover:bg-[rgb(28_25_23/0.9)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900"
    >
      <span className="material-icons text-[22px]" aria-hidden="true">{icon}</span>
    </button>
  );
}
