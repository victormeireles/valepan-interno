'use client';

import { useState, type ReactNode } from 'react';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, ControleMofoTelaDados, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { ControleMofoEncerrarForm } from './ControleMofoEncerrarForm';
import { ControleMofoMofoForm } from './ControleMofoMofoForm';
import { ControleMofoPacoteCard } from './ControleMofoPacoteCard';

type Props = {
  tela: ControleMofoTelaDados;
  onAviso: AvisoMofo;
};

export function ControleMofoFila({ tela, onAviso }: Props) {
  const [mofoId, setMofoId] = useState<string | null>(null);
  const [encerrarId, setEncerrarId] = useState<string | null>(null);
  const porId = new Map(tela.pacotes.map((pacote) => [pacote.id, pacote]));
  const atrasados = pacotesDaFila(tela.fila.atrasados, porId);
  const hoje = pacotesDaFila(tela.fila.hoje, porId);
  const conferidos = pacotesDaFila(tela.fila.conferidosHoje, porId);
  const mofo = mofoId ? porId.get(mofoId) ?? null : null;
  const encerrar = encerrarId ? porId.get(encerrarId) ?? null : null;

  const card = (pacote: PacoteTela) => (
    <ControleMofoPacoteCard
      key={pacote.id}
      pacote={pacote}
      hoje={tela.hoje}
      fotoUrl={pacote.fotoLancamentoPath ? tela.fotos[pacote.fotoLancamentoPath] : undefined}
      podeEditar={tela.podeEditar}
      onMofo={() => setMofoId(pacote.id)}
      onEncerrar={() => setEncerrarId(pacote.id)}
      onAviso={onAviso}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      <SecaoAberta titulo="Atrasados" pacotes={atrasados} destaque card={card} />
      <SecaoAberta titulo="Para hoje" pacotes={hoje} card={card} />
      <SecaoConferidos pacotes={conferidos} card={card} />
      {mofo ? (
        <ControleMofoDialogo titulo="Mofou" onFechar={() => setMofoId(null)}>
          <ControleMofoMofoForm pacote={mofo} hoje={tela.hoje} onAviso={onAviso} onFechar={() => setMofoId(null)} />
        </ControleMofoDialogo>
      ) : null}
      {encerrar ? (
        <ControleMofoDialogo titulo="Encerrar" onFechar={() => setEncerrarId(null)}>
          <ControleMofoEncerrarForm pacote={encerrar} onAviso={onAviso} onFechar={() => setEncerrarId(null)} />
        </ControleMofoDialogo>
      ) : null}
    </div>
  );
}

function pacotesDaFila(ids: string[], porId: Map<string, PacoteTela>): PacoteTela[] {
  return ids.flatMap((id) => {
    const pacote = porId.get(id);
    return pacote ? [pacote] : [];
  });
}

function SecaoAberta({
  titulo,
  pacotes,
  destaque = false,
  card,
}: {
  titulo: string;
  pacotes: PacoteTela[];
  destaque?: boolean;
  card: (pacote: PacoteTela) => ReactNode;
}) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-control">
      <header className="flex min-h-11 items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
        <h2 className="font-semibold text-stone-900">{titulo}</h2>
        <span className={`font-mono text-sm tabular-nums ${destaque && pacotes.length > 0 ? 'text-amber-800' : 'text-stone-600'}`}>
          {pacotes.length}
        </span>
      </header>
      <ListaPacotes pacotes={pacotes} card={card} />
    </section>
  );
}

function SecaoConferidos({
  pacotes,
  card,
}: {
  pacotes: PacoteTela[];
  card: (pacote: PacoteTela) => ReactNode;
}) {
  return (
    <details className="group rounded-xl border border-stone-200 bg-white shadow-control">
      <summary
        className={`${ANEL_FOCO} flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden`}
      >
        <h2 className="font-semibold text-stone-900">Conferidos hoje</h2>
        <span className="flex items-center gap-2">
          <span className="font-mono text-sm tabular-nums text-stone-600">{pacotes.length}</span>
          <span className="material-icons text-stone-500 transition-transform duration-150 group-open:rotate-180" aria-hidden="true">
            expand_more
          </span>
        </span>
      </summary>
      <div className="border-t border-stone-100">
        <ListaPacotes pacotes={pacotes} card={card} />
      </div>
    </details>
  );
}

function ListaPacotes({
  pacotes,
  card,
}: {
  pacotes: PacoteTela[];
  card: (pacote: PacoteTela) => ReactNode;
}) {
  if (pacotes.length === 0) {
    return <p className="px-4 py-4 text-sm text-stone-500">Nenhum pacote.</p>;
  }
  return <div className="flex flex-col gap-3 p-3">{pacotes.map(card)}</div>;
}
