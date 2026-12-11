'use client';

import { useMemo, useState } from 'react';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { controleMofoBuscaTexto } from '@/features/controle-mofo/controle-mofo-busca-texto';
import type {
  AvisoMofo,
  ControleMofoTelaDados,
  PacoteMofoAcoes,
  PacoteTela,
} from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoBuscaCampo } from './ControleMofoBuscaCampo';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { ControleMofoEncerrarForm } from './ControleMofoEncerrarForm';
import { ControleMofoFilaLista, type ControleMofoFilaLinha } from './ControleMofoFilaLista';
import { ControleMofoMofoForm } from './ControleMofoMofoForm';

type Props = {
  tela: ControleMofoTelaDados;
  onAviso: AvisoMofo;
} & PacoteMofoAcoes;

export function ControleMofoFila({ tela, onAviso, onEditar, onExcluir }: Props) {
  const [busca, setBusca] = useState('');
  const [mofoId, setMofoId] = useState<string | null>(null);
  const [encerrarId, setEncerrarId] = useState<string | null>(null);
  const porId = useMemo(() => new Map(tela.pacotes.map((pacote) => [pacote.id, pacote])), [tela.pacotes]);
  const listas = useMemo(() => listasDaFila(tela, busca), [tela, busca]);
  const buscaAtiva = busca.trim().length > 0;
  const mofo = mofoId ? porId.get(mofoId) ?? null : null;
  const encerrar = encerrarId ? porId.get(encerrarId) ?? null : null;
  const linha: ControleMofoFilaLinha = {
    hoje: tela.hoje,
    climaPorData: tela.climaPorData,
    fotos: tela.fotos,
    podeEditar: tela.podeEditar,
    onMofo: setMofoId,
    onEncerrar: setEncerrarId,
    onEditar,
    onExcluir,
    onAviso,
  };
  const total = listas.atrasados.length + listas.hoje.length + listas.conferidos.length;

  return (
    <div className="flex flex-col gap-4">
      {listas.totalBruto > 0 ? (
        <ControleMofoBuscaCampo valor={busca} quantidade={buscaAtiva ? total : null} onChange={setBusca} />
      ) : null}
      <ConteudoFila
        atrasados={listas.atrasados}
        hoje={listas.hoje}
        conferidos={listas.conferidos}
        buscaAtiva={buscaAtiva}
        linha={linha}
      />
      <DialogosFila
        mofo={mofo}
        encerrar={encerrar}
        hoje={tela.hoje}
        onAviso={onAviso}
        onFecharMofo={() => setMofoId(null)}
        onFecharEncerrar={() => setEncerrarId(null)}
      />
    </div>
  );
}

function DialogosFila({
  mofo,
  encerrar,
  hoje,
  onAviso,
  onFecharMofo,
  onFecharEncerrar,
}: {
  mofo: PacoteTela | null;
  encerrar: PacoteTela | null;
  hoje: string;
  onAviso: AvisoMofo;
  onFecharMofo: () => void;
  onFecharEncerrar: () => void;
}) {
  return (
    <>
      {mofo ? (
        <ControleMofoDialogo titulo="Não conforme" onFechar={onFecharMofo}>
          <ControleMofoMofoForm pacote={mofo} hoje={hoje} onAviso={onAviso} onFechar={onFecharMofo} />
        </ControleMofoDialogo>
      ) : null}
      {encerrar ? (
        <ControleMofoDialogo titulo="Encerrar" onFechar={onFecharEncerrar}>
          <ControleMofoEncerrarForm pacote={encerrar} onAviso={onAviso} onFechar={onFecharEncerrar} />
        </ControleMofoDialogo>
      ) : null}
    </>
  );
}

function listasDaFila(tela: ControleMofoTelaDados, busca: string) {
  const porId = new Map(tela.pacotes.map((pacote) => [pacote.id, pacote]));
  const brutoAtrasados = pacotesDaFila(tela.fila.atrasados, porId);
  const brutoHoje = pacotesDaFila(tela.fila.hoje, porId);
  const brutoConferidos = pacotesDaFila(tela.fila.conferidosHoje, porId);
  return {
    atrasados: controleMofoBuscaTexto.filtrar(brutoAtrasados, busca),
    hoje: controleMofoBuscaTexto.filtrar(brutoHoje, busca),
    conferidos: controleMofoBuscaTexto.filtrar(brutoConferidos, busca),
    totalBruto: brutoAtrasados.length + brutoHoje.length + brutoConferidos.length,
  };
}

function ConteudoFila({
  atrasados,
  hoje,
  conferidos,
  buscaAtiva,
  linha,
}: {
  atrasados: PacoteTela[];
  hoje: PacoteTela[];
  conferidos: PacoteTela[];
  buscaAtiva: boolean;
  linha: ControleMofoFilaLinha;
}) {
  const vazio = atrasados.length + hoje.length + conferidos.length === 0;
  if (buscaAtiva && vazio) return <BuscaVazia />;
  if (!buscaAtiva && vazio) {
    return <ResumoVazio atrasados={atrasados.length} hoje={hoje.length} conferidos={conferidos.length} />;
  }
  return (
    <>
      <GrupoAtrasados pacotes={atrasados} ocultarVazio={buscaAtiva} linha={linha} />
      <GrupoHoje pacotes={hoje} ocultarVazio={buscaAtiva} linha={linha} />
      {buscaAtiva && conferidos.length === 0 ? null : (
        <SecaoConferidos pacotes={conferidos} aberto={buscaAtiva} linha={linha} />
      )}
    </>
  );
}

function BuscaVazia() {
  return (
    <p className="rounded-xl border border-stone-200 bg-white px-4 py-4 text-sm leading-6 text-stone-700 shadow-control" aria-live="polite">
      {controleMofoBuscaTexto.textoVazio()}
    </p>
  );
}

function ResumoVazio({ atrasados, hoje, conferidos }: { atrasados: number; hoje: number; conferidos: number }) {
  return (
    <p className="rounded-xl border border-stone-200 bg-white px-4 py-4 font-mono text-sm tabular-nums text-stone-700 shadow-control">
      {controleMofoApresentacao.resumoFila(atrasados, hoje, conferidos)}
    </p>
  );
}

function GrupoAtrasados({
  pacotes,
  ocultarVazio,
  linha,
}: {
  pacotes: PacoteTela[];
  ocultarVazio: boolean;
  linha: ControleMofoFilaLinha;
}) {
  if (pacotes.length === 0) return ocultarVazio ? null : <LinhaVazia texto="Nenhum atraso." />;
  return <SecaoAberta titulo="Atrasados" pacotes={pacotes} destaque linha={linha} />;
}

function GrupoHoje({
  pacotes,
  ocultarVazio,
  linha,
}: {
  pacotes: PacoteTela[];
  ocultarVazio: boolean;
  linha: ControleMofoFilaLinha;
}) {
  if (pacotes.length === 0) return ocultarVazio ? null : <LinhaVazia texto="Nada para olhar hoje." />;
  return <SecaoAberta titulo="Para hoje" pacotes={pacotes} linha={linha} />;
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
  linha,
}: {
  titulo: string;
  pacotes: PacoteTela[];
  destaque?: boolean;
  linha: ControleMofoFilaLinha;
}) {
  return (
    <section className={`rounded-xl border border-stone-200 bg-white shadow-control ${destaque ? 'border-l-4 border-l-amber-600' : ''}`}>
      <header className="flex min-h-11 items-center justify-between gap-3 border-b border-stone-100 px-4 py-3">
        <h2 className="font-semibold text-stone-900">{titulo}</h2>
        <span className={`font-mono text-sm tabular-nums ${destaque && pacotes.length > 0 ? 'text-amber-800' : 'text-stone-600'}`}>
          {pacotes.length}
        </span>
      </header>
      <ListaPacotes pacotes={pacotes} linha={linha} />
    </section>
  );
}

function SecaoConferidos({
  pacotes,
  aberto = false,
  linha,
}: {
  pacotes: PacoteTela[];
  aberto?: boolean;
  linha: ControleMofoFilaLinha;
}) {
  if (aberto) return <SecaoAberta titulo="Conferidos hoje" pacotes={pacotes} linha={linha} />;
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
        <ListaPacotes pacotes={pacotes} linha={linha} />
      </div>
    </details>
  );
}

function ListaPacotes({ pacotes, linha }: { pacotes: PacoteTela[]; linha: ControleMofoFilaLinha }) {
  if (pacotes.length === 0) {
    return <p className="px-4 py-4 text-sm text-stone-600">Nenhum pacote.</p>;
  }
  return <ControleMofoFilaLista pacotes={pacotes} linha={linha} />;
}
