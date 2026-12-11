'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { GestoZoomFoto, vincularGestosZoom } from '@/features/controle-mofo/controle-mofo-foto-gesto';
import {
  aplicarZoom,
  medirQuadro,
  passoDaTecla,
  zoomPorPasso,
  ZOOM_MAX,
  ZOOM_MIN,
  type EstadoZoom,
} from '@/features/controle-mofo/controle-mofo-foto-zoom';

const INICIAL: EstadoZoom = { zoom: ZOOM_MIN, x: 0, y: 0 };

export function useZoomFoto<T extends HTMLElement>(quadroRef: RefObject<T | null>) {
  const [estado, setEstado] = useState<EstadoZoom>(INICIAL);
  const estadoRef = useRef(estado);
  const gesto = useRef(new GestoZoomFoto());
  const gravar = useCallback((proximo: EstadoZoom) => {
    estadoRef.current = proximo;
    setEstado(proximo);
  }, []);

  useEffect(() => {
    const quadro = quadroRef.current;
    if (!quadro) return undefined;
    return vincularGestosZoom(quadro, () => estadoRef.current, gravar, gesto.current);
  }, [quadroRef, gravar]);

  useTeclasZoom(quadroRef, estadoRef, gravar);

  const quadro = () => medirQuadro(quadroRef.current);
  return {
    estado,
    noMinimo: estado.zoom <= ZOOM_MIN,
    noMaximo: estado.zoom >= ZOOM_MAX - 0.001,
    aproximar: () => gravar(aplicarZoom(estadoRef.current, zoomPorPasso(estadoRef.current.zoom, 1), quadro())),
    afastar: () => gravar(aplicarZoom(estadoRef.current, zoomPorPasso(estadoRef.current.zoom, -1), quadro())),
    reiniciar: () => gravar(INICIAL),
    alternar: () => gravar(zoomAlternado(estadoRef.current, quadro())),
    aoPonteiroBaixo: (event: ReactPointerEvent<HTMLElement>) => {
      if (!comecarArraste(event, gesto.current, estadoRef.current)) return;
      event.preventDefault();
    },
    aoPonteiroMover: (event: ReactPointerEvent<HTMLElement>) => {
      const proximo = moverArraste(event, gesto.current, estadoRef.current, quadroRef.current);
      if (proximo) gravar(proximo);
    },
    aoPonteiroSoltar: () => gesto.current.soltarArraste(),
  };
}

function useTeclasZoom<T extends HTMLElement>(
  quadroRef: RefObject<T | null>,
  estadoRef: RefObject<EstadoZoom>,
  gravar: (estado: EstadoZoom) => void,
) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (teclaEmCampo(event)) return;
      const passo = passoDaTecla(event.key);
      if (passo == null) return;
      event.preventDefault();
      const atual = estadoRef.current ?? INICIAL;
      const quadro = medirQuadro(quadroRef.current);
      gravar(passo === 0 ? INICIAL : aplicarZoom(atual, zoomPorPasso(atual.zoom, passo), quadro));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quadroRef, estadoRef, gravar]);
}

function zoomAlternado(atual: EstadoZoom, quadro: { width: number; height: number }): EstadoZoom {
  return aplicarZoom(atual, atual.zoom > ZOOM_MIN ? ZOOM_MIN : 2, quadro);
}

function comecarArraste(
  event: ReactPointerEvent<HTMLElement>,
  gesto: GestoZoomFoto,
  estado: EstadoZoom,
): boolean {
  if (event.pointerType !== 'mouse' || event.button !== 0) return false;
  if (!gesto.iniciarArraste(event.clientX, event.clientY, estado)) return false;
  event.currentTarget.setPointerCapture(event.pointerId);
  return true;
}

function moverArraste(
  event: ReactPointerEvent<HTMLElement>,
  gesto: GestoZoomFoto,
  estado: EstadoZoom,
  quadro: HTMLElement | null,
): EstadoZoom | null {
  if (event.pointerType !== 'mouse') return null;
  return gesto.moverArraste(event.clientX, event.clientY, estado, medirQuadro(quadro));
}

function teclaEmCampo(event: KeyboardEvent): boolean {
  const alvo = event.target;
  return alvo instanceof HTMLElement && alvo.closest('input, textarea, select') != null;
}
