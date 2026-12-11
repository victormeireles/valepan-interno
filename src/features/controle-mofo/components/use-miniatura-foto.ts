'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PressaoMiniatura } from '@/features/controle-mofo/controle-mofo-foto-pressao';
import {
  posicaoPreviewFoto,
  type AncoraPreview,
} from '@/features/controle-mofo/controle-mofo-foto-preview-posicao';

type Posicao = { top: number; left: number };

export function useMiniaturaFoto() {
  const [aberta, setAberta] = useState(false);
  const [preview, setPreview] = useState<Posicao | null>(null);
  const pressao = useRef(new PressaoMiniatura());
  const abertaRef = useRef(aberta);
  abertaRef.current = aberta;

  useEffect(() => () => pressao.current.cancelar(), []);
  useEffect(() => {
    if (!preview) return undefined;
    const fechar = () => setPreview(null);
    window.addEventListener('scroll', fechar, true);
    return () => window.removeEventListener('scroll', fechar, true);
  }, [preview]);

  const mostrar = (elemento: HTMLElement) => {
    if (abertaRef.current) return;
    setPreview(posicaoPreviewFoto(ancoraDe(elemento)));
  };
  const abrir = () => {
    setPreview(null);
    setAberta(true);
  };

  return {
    aberta,
    preview,
    fechar: () => setAberta(false),
    aoEntrar: mostrar,
    aoSair: () => setPreview(null),
    ...eventosPressao(pressao.current, mostrar, () => setPreview(null), abrir),
  };
}

function eventosPressao(
  pressao: PressaoMiniatura,
  mostrar: (elemento: HTMLElement) => void,
  esconder: () => void,
  abrir: () => void,
) {
  return {
    aoPressionar(event: ReactPointerEvent<HTMLButtonElement>) {
      if (event.pointerType === 'mouse') return;
      const alvo = event.currentTarget;
      pressao.iniciar(event.clientX, event.clientY, () => mostrar(alvo));
    },
    aoMover(event: ReactPointerEvent<HTMLButtonElement>) {
      if (event.pointerType === 'mouse') return;
      if (pressao.mover(event.clientX, event.clientY)) esconder();
    },
    aoSoltar() {
      if (pressao.soltar()) esconder();
    },
    aoInterromper() {
      if (pressao.interromper()) esconder();
    },
    aoClicar() {
      if (pressao.consumirClique()) return;
      abrir();
    },
  };
}

function ancoraDe(elemento: HTMLElement): AncoraPreview {
  const rect = elemento.getBoundingClientRect();
  return { left: rect.left, right: rect.right, top: rect.top, height: rect.height };
}
