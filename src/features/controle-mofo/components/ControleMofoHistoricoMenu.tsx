'use client';

import { useState } from 'react';
import type { PacoteMofoAcoes, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoFotoExpansivel, ControleMofoFotoNome } from './ControleMofoFotoExpansivel';
import { ControleMofoPacoteMenu } from './ControleMofoPacoteMenu';

export type CorrecoesHistorico = {
  onCorrigir: (pacote: PacoteTela) => void;
  onDesfazer: (pacote: PacoteTela) => void;
  onReabrir: (pacote: PacoteTela) => void;
};

export function NomeComFoto({ pacote, fotos }: { pacote: PacoteTela; fotos: Record<string, string> }) {
  return (
    <div className="flex items-center gap-2">
      <FotoNaoConformidade pacote={pacote} fotos={fotos} />
      <span>{pacote.produtoNome}</span>
    </div>
  );
}

export function FotoNaoConformidade({ pacote, fotos }: { pacote: PacoteTela; fotos: Record<string, string> }) {
  const url = pacote.fotoMofoPath ? fotos[pacote.fotoMofoPath] : undefined;
  if (!url) return null;
  return <ControleMofoFotoExpansivel url={url} nome={pacote.produtoNome} classe="h-12 w-12 rounded-lg" />;
}

export function MenuHistorico({
  pacote,
  fotos,
  podeEditar,
  correcoes,
  onEditar,
  onExcluir,
}: {
  pacote: PacoteTela;
  fotos: Record<string, string>;
  podeEditar: boolean;
  correcoes: CorrecoesHistorico;
} & PacoteMofoAcoes) {
  const [verCadastro, setVerCadastro] = useState(false);
  const urlCadastro = pacote.fotoLancamentoPath ? fotos[pacote.fotoLancamentoPath] : undefined;
  const naoConforme = podeEditar && pacote.situacao === 'mofou';
  return (
    <>
      <ControleMofoPacoteMenu
        rotulo={pacote.produtoNome}
        onVerFoto={urlCadastro ? () => setVerCadastro(true) : undefined}
        onEditar={podeEditar ? () => onEditar(pacote) : undefined}
        onEditarNaoConformidade={naoConforme ? () => correcoes.onCorrigir(pacote) : undefined}
        onDesfazerNaoConformidade={naoConforme ? () => correcoes.onDesfazer(pacote) : undefined}
        onCancelarEncerramento={
          podeEditar && pacote.situacao === 'encerrado' ? () => correcoes.onReabrir(pacote) : undefined
        }
        onExcluir={podeEditar ? () => onExcluir(pacote) : undefined}
      />
      {verCadastro && urlCadastro ? (
        <ControleMofoFotoNome url={urlCadastro} nome={pacote.produtoNome} onFechar={() => setVerCadastro(false)} />
      ) : null}
    </>
  );
}
