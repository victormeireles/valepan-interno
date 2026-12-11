'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import ModalPortal from '@/components/ui/ModalPortal';
import {
  indiceFotoPacote,
  type FotoPacoteVista,
} from '@/features/controle-mofo/controle-mofo-fotos-pacote';
import { ControleMofoFotoBotao } from './ControleMofoFotoBotao';
import { ControleMofoFotoZoom } from './ControleMofoFotoZoom';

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
      className="fixed inset-0 z-[80] flex flex-col bg-stone-900/80"
      onClick={onFechar}
    >
      <div className="flex justify-end p-3">
        <ControleMofoFotoBotao icon="close" label="Fechar foto" onClick={onFechar} />
      </div>
      <div className="flex min-h-0 flex-1 items-stretch justify-center gap-2 px-3 pb-3 sm:gap-4 sm:px-8">
        {total > 1 ? (
          <span className="self-center">
            <ControleMofoFotoBotao icon="chevron_left" label="Foto anterior" onClick={() => onIr(-1)} />
          </span>
        ) : null}
        <FiguraFoto foto={foto} indice={indice} total={total} />
        {total > 1 ? (
          <span className="self-center">
            <ControleMofoFotoBotao icon="chevron_right" label="Próxima foto" onClick={() => onIr(1)} />
          </span>
        ) : null}
      </div>
    </div>
  );
}

function FiguraFoto({ foto, indice, total }: { foto: FotoComUrl; indice: number; total: number }) {
  return (
    <figure
      className="flex h-full min-h-0 w-full min-w-0 max-w-[52rem] flex-1 flex-col items-center gap-3"
      onClick={(event) => event.stopPropagation()}
    >
      <ControleMofoFotoZoom key={foto.path} url={foto.url} alt={foto.rotulo} />
      <figcaption className="shrink-0 rounded-full bg-[rgb(28_25_23/0.72)] px-3 py-1 text-sm text-stone-50 ring-1 ring-white/15">
        {foto.rotulo}
        {total > 1 ? <span className="ml-2 font-mono tabular-nums">{indice + 1}/{total}</span> : null}
      </figcaption>
    </figure>
  );
}
