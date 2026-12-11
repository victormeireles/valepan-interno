'use client';

import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { FotoPacoteVista } from '@/features/controle-mofo/controle-mofo-fotos-pacote';
import { ControleMofoFotoAmpliada } from './ControleMofoFotoAmpliada';
import { ControleMofoFotoPreview } from './ControleMofoFotoPreview';
import { useMiniaturaFoto } from './use-miniatura-foto';

type Props = {
  url: string;
  nome: string;
  classe: string;
};

export function ControleMofoFotoNome({
  url,
  nome,
  onFechar,
}: {
  url: string;
  nome: string;
  onFechar: () => void;
}) {
  return <ControleMofoFotoAmpliada fotos={[fotoDoNome(url, nome)]} inicial={0} onFechar={onFechar} />;
}

export function ControleMofoFotoExpansivel({ url, nome, classe }: Props) {
  const miniatura = useMiniaturaFoto();
  return (
    <>
      <button
        type="button"
        className={`${ANEL_FOCO} shrink-0 cursor-pointer touch-manipulation select-none overflow-hidden border border-stone-200 bg-white [-webkit-touch-callout:none] ${classe}`}
        aria-label={`Ampliar foto de ${nome}`}
        title="Abrir foto"
        onMouseEnter={(event) => miniatura.aoEntrar(event.currentTarget)}
        onMouseLeave={miniatura.aoSair}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) miniatura.aoEntrar(event.currentTarget);
        }}
        onBlur={miniatura.aoSair}
        onPointerDown={miniatura.aoPressionar}
        onPointerMove={miniatura.aoMover}
        onPointerUp={miniatura.aoSoltar}
        onPointerCancel={miniatura.aoSoltar}
        onPointerLeave={(event) => {
          if (event.pointerType !== 'mouse') miniatura.aoInterromper();
        }}
        onContextMenu={(event) => {
          if (window.matchMedia('(pointer: coarse)').matches) event.preventDefault();
        }}
        onClick={miniatura.aoClicar}
      >
        {/* URL assinada e temporária; next/image exigiria o host do storage. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" draggable={false} className="pointer-events-none h-full w-full object-cover" />
      </button>
      <ControleMofoFotoPreview url={url} posicao={miniatura.preview} />
      {miniatura.aberta ? (
        <ControleMofoFotoNome url={url} nome={nome} onFechar={miniatura.fechar} />
      ) : null}
    </>
  );
}

export function ControleMofoFotoAtual({
  url,
  temFoto,
  nome,
}: {
  url: string | null;
  temFoto: boolean;
  nome: string;
}) {
  return (
    <div className="flex flex-col items-start gap-1.5">
      <span className="text-sm font-medium text-stone-700">Foto atual</span>
      <EstadoFoto url={url} temFoto={temFoto} nome={nome} />
    </div>
  );
}

function EstadoFoto({ url, temFoto, nome }: { url: string | null; temFoto: boolean; nome: string }) {
  if (!temFoto) return <p className="text-sm text-stone-500">Sem foto.</p>;
  if (!url) return <p className="text-sm text-stone-500">Foto indisponível.</p>;
  return <ControleMofoFotoExpansivel url={url} nome={nome} classe="h-40 w-40 rounded-xl" />;
}

function fotoDoNome(url: string, nome: string): FotoPacoteVista & { url: string } {
  return { path: url, rotulo: nome, rotuloCurto: nome, url };
}
