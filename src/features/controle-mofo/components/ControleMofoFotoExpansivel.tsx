'use client';

import { useState } from 'react';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { FotoPacoteVista } from '@/features/controle-mofo/controle-mofo-fotos-pacote';
import { ControleMofoFotoAmpliada } from './ControleMofoFotoAmpliada';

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
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <button
        type="button"
        className={`${ANEL_FOCO} shrink-0 cursor-pointer overflow-hidden border border-stone-200 bg-white ${classe}`}
        aria-label={`Ampliar foto de ${nome}`}
        onClick={() => setAberta(true)}
      >
        {/* URL assinada e temporária; next/image exigiria o host do storage. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="" className="h-full w-full object-cover" />
      </button>
      {aberta ? (
        <ControleMofoFotoNome url={url} nome={nome} onFechar={() => setAberta(false)} />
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
