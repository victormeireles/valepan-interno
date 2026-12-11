'use client';

import { useState } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, ClimaDiaTela, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoFilaBotoes, ControleMofoFilaMenu } from './ControleMofoFilaAcoes';
import { ControleMofoFotoExpansivel } from './ControleMofoFotoExpansivel';
import { ControleMofoHistoricoDetalhe } from './ControleMofoHistoricoDetalhe';
import { ControleMofoClimaMarcador } from './ControleMofoClimaMarcador';
import { ControleMofoDataProducao, ControleMofoDiaPacote, ControleMofoNotaPacote } from './ControleMofoNota';

export type ControleMofoFilaLinha = {
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
  onMofo: (id: string) => void;
  onEncerrar: (id: string) => void;
  onEditar: (pacote: PacoteTela) => void;
  onExcluir: (pacote: PacoteTela) => void;
  onAviso: AvisoMofo;
};

type Resumo = { producao: string; dias: number | null };

export function ControleMofoFilaLista({ pacotes, linha }: { pacotes: PacoteTela[]; linha: ControleMofoFilaLinha }) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <Tabela pacotes={pacotes} linha={linha} />
      </div>
      <div className="md:hidden">
        {pacotes.map((pacote) => (
          <Cartao key={pacote.id} pacote={pacote} linha={linha} />
        ))}
      </div>
    </>
  );
}

function Tabela({ pacotes, linha }: { pacotes: PacoteTela[]; linha: ControleMofoFilaLinha }) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-stone-200 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-stone-500">
          <th className="px-3 py-2 font-medium">Produto</th>
          <th className="px-3 py-2 font-medium">Produção</th>
          <th className="px-3 py-2 text-right font-medium">Dias</th>
          <th className="px-3 py-2 font-medium">Clima</th>
          <th className="px-3 py-2"><span className="sr-only">Olhadas</span></th>
          <th className="px-3 py-2"><span className="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        {pacotes.map((pacote) => (
          <Linha key={pacote.id} pacote={pacote} linha={linha} />
        ))}
      </tbody>
    </table>
  );
}

function Linha({ pacote, linha }: { pacote: PacoteTela; linha: ControleMofoFilaLinha }) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, linha);
  const fotoUrl = urlDaFoto(pacote, linha.fotos);
  return (
    <>
      <tr className="border-b border-stone-100 even:bg-stone-50 hover:bg-amber-50">
        <td className="px-3 py-2 font-medium text-stone-900">
          <Nome pacote={pacote} fotos={linha.fotos} />
        </td>
        <td className="whitespace-nowrap px-3 py-2 text-stone-700">
          <ControleMofoDataProducao pacote={pacote} texto={resumo.producao} />
        </td>
        <td className="px-3 py-2 text-right"><Dias dias={resumo.dias} /></td>
        <td className="px-3 py-2">
          <ControleMofoClimaMarcador dia={linha.climaPorData[pacote.dataProducao]} />
        </td>
        <td className="px-3 py-2">
          <BotaoOlhadas aberto={aberto} onClick={() => setAberto((valor) => !valor)} />
        </td>
        <td className="px-3 py-2">
          <div className="flex flex-nowrap items-center gap-2">
            <Acoes pacote={pacote} linha={linha} fotoUrl={fotoUrl} />
          </div>
        </td>
      </tr>
      {aberto ? (
        <tr className="border-b border-stone-100">
          <td colSpan={6} className="p-0">
            <ControleMofoHistoricoDetalhe pacote={pacote} />
          </td>
        </tr>
      ) : null}
    </>
  );
}

function Cartao({ pacote, linha }: { pacote: PacoteTela; linha: ControleMofoFilaLinha }) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, linha);
  const fotoUrl = urlDaFoto(pacote, linha.fotos);
  return (
    <article className="border-b border-stone-100 even:bg-stone-50">
      <div className="flex items-start gap-2 px-4 py-3">
        <FotoLancamento pacote={pacote} fotos={linha.fotos} />
        <button
          type="button"
          className={`${ANEL_FOCO} flex min-h-11 min-w-0 flex-1 cursor-pointer touch-manipulation flex-col gap-1 text-left hover:bg-amber-50`}
          aria-expanded={aberto}
          onClick={() => setAberto((valor) => !valor)}
        >
          <span className="font-medium text-stone-900">{pacote.produtoNome}</span>
          <span className="font-mono text-sm tabular-nums text-stone-700">{resumo.producao}</span>
          <span className="text-sm text-stone-700">Dias <Dias dias={resumo.dias} /></span>
        </button>
        <ControleMofoClimaMarcador dia={linha.climaPorData[pacote.dataProducao]} />
        <ControleMofoNotaPacote pacote={pacote} />
        <ControleMofoDiaPacote pacote={pacote} />
        <ControleMofoFilaMenu
          pacote={pacote}
          fotoUrl={fotoUrl}
          podeEditar={linha.podeEditar}
          onEditar={() => linha.onEditar(pacote)}
          onExcluir={() => linha.onExcluir(pacote)}
        />
      </div>
      {linha.podeEditar ? (
        <div className="flex flex-wrap gap-2 px-4 py-3">
          <ControleMofoFilaBotoes
            pacote={pacote}
            podeEditar={linha.podeEditar}
            onMofo={() => linha.onMofo(pacote.id)}
            onEncerrar={() => linha.onEncerrar(pacote.id)}
            onAviso={linha.onAviso}
          />
        </div>
      ) : null}
      {aberto ? <ControleMofoHistoricoDetalhe pacote={pacote} /> : null}
    </article>
  );
}

function Acoes({
  pacote,
  linha,
  fotoUrl,
}: {
  pacote: PacoteTela;
  linha: ControleMofoFilaLinha;
  fotoUrl: string | undefined;
}) {
  return (
    <>
      <ControleMofoFilaBotoes
        pacote={pacote}
        podeEditar={linha.podeEditar}
        onMofo={() => linha.onMofo(pacote.id)}
        onEncerrar={() => linha.onEncerrar(pacote.id)}
        onAviso={linha.onAviso}
      />
      <ControleMofoFilaMenu
        pacote={pacote}
        fotoUrl={fotoUrl}
        podeEditar={linha.podeEditar}
        onEditar={() => linha.onEditar(pacote)}
        onExcluir={() => linha.onExcluir(pacote)}
      />
    </>
  );
}

function Nome({ pacote, fotos }: { pacote: PacoteTela; fotos: Record<string, string> }) {
  return (
    <div className="flex items-center gap-2">
      <FotoLancamento pacote={pacote} fotos={fotos} />
      <span className="min-w-0">{pacote.produtoNome}</span>
      <ControleMofoNotaPacote pacote={pacote} />
    </div>
  );
}

function FotoLancamento({ pacote, fotos }: { pacote: PacoteTela; fotos: Record<string, string> }) {
  if (!pacote.fotoLancamentoPath) return null;
  const url = fotos[pacote.fotoLancamentoPath];
  if (!url) {
    return (
      <span
        className="grid h-12 w-12 shrink-0 place-items-center rounded-lg border border-stone-200 bg-stone-50"
        aria-label="Foto indisponível"
      >
        <span className="material-icons text-stone-400" aria-hidden="true">image</span>
      </span>
    );
  }
  return <ControleMofoFotoExpansivel url={url} nome={pacote.produtoNome} classe="h-12 w-12 rounded-lg" />;
}

function resumoDe(pacote: PacoteTela, linha: ControleMofoFilaLinha): Resumo {
  return {
    producao: pacote.horaEmbalagem
      ? `${formatISODateBr(pacote.dataProducao)} · ${pacote.horaEmbalagem}`
      : formatISODateBr(pacote.dataProducao),
    dias: controleMofoApresentacao.diasHistorico(pacote.situacao, pacote.dataProducao, pacote.dataMofo, linha.hoje),
  };
}

function urlDaFoto(pacote: PacoteTela, fotos: Record<string, string>): string | undefined {
  if (!pacote.fotoLancamentoPath) return undefined;
  return fotos[pacote.fotoLancamentoPath];
}

function BotaoOlhadas({ aberto, onClick }: { aberto: boolean; onClick: () => void }) {
  return (
    <IconButton
      icon={aberto ? 'expand_less' : 'expand_more'}
      label={aberto ? 'Fechar olhadas' : 'Ver olhadas'}
      size="lg"
      className={ANEL_FOCO}
      aria-expanded={aberto}
      onClick={onClick}
    />
  );
}

function Dias({ dias }: { dias: number | null }) {
  if (dias == null) return null;
  return <span className="font-mono tabular-nums text-stone-800">{dias}</span>;
}

