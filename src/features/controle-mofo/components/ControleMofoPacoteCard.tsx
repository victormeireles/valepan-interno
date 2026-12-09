'use client';

import { useState } from 'react';
import { conferirPacoteMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoPacoteMenu } from './ControleMofoPacoteMenu';
import { useResultadoMofo } from './use-resultado-mofo';

type Props = {
  pacote: PacoteTela;
  hoje: string;
  fotoUrl: string | undefined;
  podeEditar: boolean;
  onMofo: () => void;
  onEncerrar: () => void;
  onEditar: () => void;
  onExcluir: () => void;
  onAviso: AvisoMofo;
};

export function ControleMofoPacoteCard({
  pacote,
  hoje,
  fotoUrl,
  podeEditar,
  onMofo,
  onEncerrar,
  onEditar,
  onExcluir,
  onAviso,
}: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [conferindo, setConferindo] = useState(false);

  const conferir = async () => {
    setConferindo(true);
    const resultado = await conferirPacoteMofo(pacote.id);
    setConferindo(false);
    publicar(resultado.success, resultado.success ? 'Pacote conferido.' : resultado.error);
  };

  return (
    <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-control">
      <div className="flex gap-3">
        <Miniatura pacote={pacote} fotoUrl={fotoUrl} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-semibold leading-snug text-stone-900">{pacote.produtoNome}</h3>
            {podeEditar ? (
              <ControleMofoPacoteMenu
                rotulo={pacote.produtoNome}
                onEditar={onEditar}
                onExcluir={onExcluir}
              />
            ) : null}
          </div>
          <p className="mt-1 font-mono text-sm tabular-nums text-stone-700">
            {formatISODateBr(pacote.dataProducao)}
            {' · '}
            {controleMofoApresentacao.idadeTexto(pacote.dataProducao, hoje)}
          </p>
          <p className="mt-1 text-sm text-stone-600">
            {controleMofoApresentacao.textoUltimaOlhada(pacote.olhadas)}
          </p>
        </div>
      </div>
      {podeEditar ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="lg" className={ANEL_FOCO} icon="check" disabled={conferindo} onClick={() => void conferir()}>
            Conforme
          </Button>
          <Button size="lg" className={ANEL_FOCO} variant="danger" icon="warning" disabled={conferindo} onClick={onMofo}>
            Não conforme
          </Button>
          <Button size="lg" className={ANEL_FOCO} variant="secondary" icon="block" disabled={conferindo} onClick={onEncerrar}>
            Encerrar
          </Button>
        </div>
      ) : null}
    </article>
  );
}

function Miniatura({ pacote, fotoUrl }: { pacote: PacoteTela; fotoUrl: string | undefined }) {
  if (!pacote.fotoLancamentoPath) return null;
  if (!fotoUrl) {
    return (
      <span
        className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-stone-200 bg-stone-50"
        aria-label="Foto indisponível"
      >
        <span className="material-icons text-stone-400" aria-hidden="true">image</span>
      </span>
    );
  }
  return (
    <a
      href={fotoUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="block h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-stone-200"
      aria-label={`Abrir foto de ${pacote.produtoNome}`}
    >
      {/* URL assinada e temporária; next/image exigiria o host do storage. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={fotoUrl}
        alt={`Lançamento de ${pacote.produtoNome}`}
        loading="lazy"
        decoding="async"
        fetchPriority="low"
        className="h-full w-full object-cover"
      />
    </a>
  );
}
