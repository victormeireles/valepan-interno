'use client';

import { useRef, type RefObject } from 'react';
import { percentualZoom, ZOOM_MIN } from '@/features/controle-mofo/controle-mofo-foto-zoom';
import { ControleMofoFotoBotao } from './ControleMofoFotoBotao';
import { useZoomFoto } from './use-zoom-foto';

type ControleZoom = ReturnType<typeof useZoomFoto>;

export function ControleMofoFotoZoom({ url, alt }: { url: string; alt: string }) {
  const quadroRef = useRef<HTMLDivElement>(null);
  const zoom = useZoomFoto(quadroRef);
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col items-center gap-3">
      <QuadroFoto quadroRef={quadroRef} url={url} alt={alt} zoom={zoom} />
      <ControlesZoom zoom={zoom} />
    </div>
  );
}

function QuadroFoto({
  quadroRef,
  url,
  alt,
  zoom,
}: {
  quadroRef: RefObject<HTMLDivElement | null>;
  url: string;
  alt: string;
  zoom: ControleZoom;
}) {
  const ampliado = zoom.estado.zoom > ZOOM_MIN;
  return (
    <div
      ref={quadroRef}
      className={[
        'relative min-h-48 w-full flex-1 overflow-hidden rounded-xl touch-none',
        ampliado ? 'cursor-grab active:cursor-grabbing' : '',
      ].join(' ')}
      onDoubleClick={(event) => {
        event.stopPropagation();
        zoom.alternar();
      }}
      onPointerDown={zoom.aoPonteiroBaixo}
      onPointerMove={zoom.aoPonteiroMover}
      onPointerUp={zoom.aoPonteiroSoltar}
      onPointerCancel={zoom.aoPonteiroSoltar}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        draggable={false}
        style={{ transform: transformar(zoom.estado) }}
        className="absolute left-1/2 top-1/2 max-h-full max-w-full select-none object-contain"
      />
    </div>
  );
}

function ControlesZoom({ zoom }: { zoom: ControleZoom }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-1.5" role="group" aria-label="Zoom da foto">
      <ControleMofoFotoBotao icon="zoom_out" label="Afastar" title="Afastar (-)" disabled={zoom.noMinimo} onClick={zoom.afastar} />
      <span className="min-w-14 text-center font-mono text-sm tabular-nums text-stone-50">
        {percentualZoom(zoom.estado.zoom)}
      </span>
      <ControleMofoFotoBotao icon="zoom_in" label="Aproximar" title="Aproximar (+)" disabled={zoom.noMaximo} onClick={zoom.aproximar} />
      <ControleMofoFotoBotao icon="fit_screen" label="Tamanho original" title="Tamanho original (0)" disabled={zoom.noMinimo} onClick={zoom.reiniciar} />
    </div>
  );
}

function transformar(estado: { zoom: number; x: number; y: number }): string {
  return `translate(calc(-50% + ${estado.x}px), calc(-50% + ${estado.y}px)) scale(${estado.zoom})`;
}
