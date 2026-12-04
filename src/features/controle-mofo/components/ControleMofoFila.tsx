'use client';

import { useState, type ReactNode } from 'react';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, ControleMofoTelaDados, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { ControleMofoEncerrarForm } from './ControleMofoEncerrarForm';
import { ControleMofoExcluirDialogo } from './ControleMofoExcluirForm';
import { ControleMofoMofoForm } from './ControleMofoMofoForm';
import { ControleMofoPacoteCard } from './ControleMofoPacoteCard';

type Props = {
  tela: ControleMofoTelaDados;
  onAviso: AvisoMofo;
};

export function ControleMofoFila({ tela, onAviso }: Props) {
  const [mofoId, setMofoId] = useState<string | null>(null);
  const [encerrarId, setEncerrarId] = useState<string | null>(null);
  const [excluirId, setExcluirId] = useState<string | null>(null);
  const porId = new Map(tela.pacotes.map((pacote) => [pacote.id, pacote]));
  const atrasados = pacotesDaFila(tela.fila.atrasados, porId);
  const hoje = pacotesDaFila(tela.fila.hoje, porId);
  const conferidos = pacotesDaFila(tela.fila.conferidosHoje, porId);
  const mofo = mofoId ? porId.get(mofoId) ?? null : null;
  const encerrar = encerrarId ? porId.get(encerrarId) ?? null : null;
  const excluir = excluirId ? porId.get(excluirId) ?? null : null;

  const card = (pacote: PacoteTela) => (
    <ControleMofoPacoteCard
      key={pacote.id}
      pacote={pacote}
      hoje={tela.hoje}
      fotoUrl={pacote.fotoLancamentoPath ? tela.fotos[pacote.fotoLancamentoPath] : undefined}
      podeEditar={tela.podeEditar}
      onMofo={() => setMofoId(pacote.id)}
      onEncerrar={() => setEncerrarId(pacote.id)}
      onExcluir={() => setExcluirId(pacote.id)}
      onAviso={onAviso}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      {filaVazia(atrasados, hoje, conferidos) ? (
        <ResumoVazio atrasados={atrasados.length} hoje={hoje.length} conferidos={conferidos.length} />
      ) : (
        <>
          <GrupoAtrasados pacotes={atrasados} card={card} />
          <GrupoHoje pacotes={hoje} card={card} />
          <SecaoConferidos pacotes={conferidos} card={card} />
        </>
      )}
      <DialogosFila
        mofo={mofo}
        encerrar={encerrar}
        excluir={excluir}
        hoje={tela.hoje}
        onAviso={onAviso}
        onFecharMofo={() => setMofoId(null)}
        onFecharEncerrar={() => setEncerrarId(null)}
        onFecharExcluir={() => setExcluirId(null)}
      />
    </div>
  );
}

function DialogosFila({
  mofo,
  encerrar,
  excluir,
  hoje,
  onAviso,
  onFecharMofo,
  onFecharEncerrar,
  onFecharExcluir,
}: {
  mofo: PacoteTela | null;
  encerrar: PacoteTela | null;
  excluir: PacoteTela | null;
  hoje: string;
  onAviso: AvisoMofo;
  onFecharMofo: () => void;
  onFecharEncerrar: () => void;
  onFecharExcluir: () => void;
}) {
  return (
    <>
      {mofo ? (
        <ControleMofoDialogo titulo="Mofou" onFechar={onFecharMofo}>
          <ControleMofoMofoForm pacote={mofo} hoje={hoje} onAviso={onAviso} onFechar={onFecharMofo} />
        </ControleMofoDialogo>
      ) : null}
      {encerrar ? (
        <ControleMofoDialogo titulo="Encerrar" onFechar={onFecharEncerrar}>
          <ControleMofoEncerrarForm pacote={encerrar} onAviso={onAviso} onFechar={onFecharEncerrar} />
        </ControleMofoDialogo>
      ) : null}
      <ControleMofoExcluirDialogo pacote={excluir} onAviso={onAviso} onFechar={onFecharExcluir} />
    </>
  );
}

function filaVazia(atrasados: PacoteTela[], hoje: PacoteTela[], conferidos: PacoteTela[]): boolean {
  return atrasados.length + hoje.length + conferidos.length === 0;
}

function ResumoVazio({ atrasados, hoje, conferidos }: { atrasados: number; hoje: number; conferidos: number }) {
  return (
    <p className="rounded-xl border border-stone-200 bg-white px-4 py-4 font-mono text-sm tabular-nums text-stone-700 shadow-control">
      {controleMofoApresentacao.resumoFila(atrasados, hoje, conferidos)}
    </p>
  );
}

function GrupoAtrasados({ pacotes, card }: { pacotes: PacoteTela[]; card: (pacote: PacoteTela) => ReactNode }) {
  if (pacotes.length === 0) return <LinhaVazia texto="Nenhum atraso." />;
  return <SecaoAberta titulo="Atrasados" pacotes={pacotes} destaque card={card} />;
}

function GrupoHoje({ pacotes, card }: { pacotes: PacoteTela[]; card: (pacote: PacoteTela) => ReactNode }) {
  if (pacotes.length === 0) return <LinhaVazia texto="Nada para olhar hoje." />;
  return <SecaoAberta titulo="Para hoje" pacotes={pacotes} card={card} />;
}

function LinhaVazia({ texto }: { texto: string }) {
  return <p className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600 shadow-control">{texto}</p>;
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
    <section className={`rounded-xl border border-stone-200 bg-white shadow-control ${destaque ? 'border-l-4 border-l-amber-600' : ''}`}>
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
