'use client';

import { useState } from 'react';

type FotoVistaProps = {
  titulo: string;
  url: string | null;
  id: string | null;
  destaque?: boolean;
};

/** A URL do Drive é uma página HTML; a imagem vem pelo app. */
function enderecoDaImagem(id: string): string {
  return `/api/photo/raw/${encodeURIComponent(id)}`;
}

export function FotoVista({ titulo, url, id, destaque = false }: FotoVistaProps) {
  if (!url) return null;
  const tituloClasse = destaque
    ? 'text-sm font-semibold text-stone-900'
    : 'text-[11px] font-semibold uppercase tracking-wide text-stone-500';
  const caixa = destaque
    ? 'space-y-3 rounded-xl border border-stone-200 bg-white p-4 shadow-sm'
    : 'space-y-2';

  return (
    <section className={caixa}>
      <h2 className={tituloClasse}>{titulo}</h2>
      <MolduraFoto titulo={titulo} url={url} id={id} />
    </section>
  );
}

function MolduraFoto({ titulo, url, id }: { titulo: string; url: string; id: string | null }) {
  const [falhou, setFalhou] = useState(false);
  if (!id || falhou) return <LinkFoto url={url} />;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Abrir ${titulo.toLowerCase()} em tamanho maior`}
      className="flex h-[min(26rem,calc(100dvh-22.5rem))] w-full max-w-sm cursor-pointer touch-manipulation items-center justify-center overflow-hidden rounded-xl border border-stone-200 bg-stone-100 outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={enderecoDaImagem(id)}
        alt={titulo}
        className="max-h-full max-w-full object-contain"
        onError={() => setFalhou(true)}
      />
    </a>
  );
}

function LinkFoto({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 cursor-pointer touch-manipulation items-center gap-2 rounded-xl text-sm font-medium text-amber-800 outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
    >
      <span className="material-icons text-[20px]" aria-hidden="true">
        photo
      </span>
      Abrir foto
    </a>
  );
}
