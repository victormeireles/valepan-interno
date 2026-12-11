'use client';

import { useState } from 'react';
import { conferirPacoteMofo } from '@/app/actions/controle-mofo-actions';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoFotoNome } from './ControleMofoFotoExpansivel';
import { ControleMofoPacoteMenu } from './ControleMofoPacoteMenu';
import { useResultadoMofo } from './use-resultado-mofo';

type Props = {
  pacote: PacoteTela;
  fotoUrl: string | undefined;
  podeEditar: boolean;
  onMofo: () => void;
  onEncerrar: () => void;
  onEditar: () => void;
  onExcluir: () => void;
  onAviso: AvisoMofo;
};

export function ControleMofoFilaBotoes({
  pacote,
  podeEditar,
  onMofo,
  onEncerrar,
  onAviso,
}: Pick<Props, 'pacote' | 'podeEditar' | 'onMofo' | 'onEncerrar' | 'onAviso'>) {
  const publicar = useResultadoMofo(onAviso);
  const [conferindo, setConferindo] = useState(false);

  const conferir = async () => {
    setConferindo(true);
    const resultado = await conferirPacoteMofo(pacote.id);
    setConferindo(false);
    publicar(resultado.success, resultado.success ? 'Pacote conferido.' : resultado.error);
  };

  if (!podeEditar) return null;
  return (
    <>
      <BotaoFila icon="check" label="Conforme" tom="primario" disabled={conferindo} onClick={() => void conferir()} />
      <BotaoFila icon="warning" label="Não conforme" tom="perigo" disabled={conferindo} onClick={onMofo} />
      <BotaoFila icon="block" label="Encerrar" tom="neutro" disabled={conferindo} onClick={onEncerrar} />
    </>
  );
}

const TOM_BOTAO = {
  primario: 'border-amber-700/70 bg-accent text-white shadow-accent hover:bg-accent-hover',
  perigo: 'border-red-200 bg-white text-red-700 hover:bg-red-50',
  neutro: 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50',
} as const;

function BotaoFila({
  icon,
  label,
  tom,
  disabled,
  onClick,
}: {
  icon: string;
  label: string;
  tom: keyof typeof TOM_BOTAO;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`${ANEL_FOCO} inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-[9px] border transition-[background,box-shadow,border-color] duration-150 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none ${TOM_BOTAO[tom]}`}
    >
      <span className="material-icons text-[22px]" aria-hidden="true">{icon}</span>
    </button>
  );
}

export function ControleMofoFilaMenu({
  pacote,
  fotoUrl,
  podeEditar,
  onEditar,
  onExcluir,
}: Pick<Props, 'pacote' | 'fotoUrl' | 'podeEditar' | 'onEditar' | 'onExcluir'>) {
  const [verFoto, setVerFoto] = useState(false);
  return (
    <>
      <ControleMofoPacoteMenu
        rotulo={pacote.produtoNome}
        onVerFoto={fotoUrl ? () => setVerFoto(true) : undefined}
        onEditar={podeEditar ? onEditar : undefined}
        onExcluir={podeEditar ? onExcluir : undefined}
      />
      {verFoto && fotoUrl ? (
        <ControleMofoFotoNome url={fotoUrl} nome={pacote.produtoNome} onFechar={() => setVerFoto(false)} />
      ) : null}
    </>
  );
}
