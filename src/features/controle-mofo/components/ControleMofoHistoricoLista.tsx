'use client';

import { useState } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { formatISODateBr } from '@/lib/utils/date-utils';
import {
  ANEL_FOCO,
  ROTULO_SITUACAO,
  controleMofoApresentacao,
} from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { ClimaDiaTela, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoHistoricoDetalhe } from './ControleMofoHistoricoDetalhe';

type ResumoLinha = {
  producao: string;
  situacao: string;
  dias: number | null;
  clima: string;
};

type Props = {
  linhas: PacoteTela[];
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
  onExcluir: (id: string) => void;
};

export function ControleMofoHistoricoLista(props: Props) {
  return (
    <>
      <div className="hidden md:block overflow-x-auto">
        <TabelaHistorico {...props} />
      </div>
      <div className="md:hidden">
        {props.linhas.map((pacote) => (
          <CartaoHistorico
            key={pacote.id}
            pacote={pacote}
            hoje={props.hoje}
            climaPorData={props.climaPorData}
            fotos={props.fotos}
            podeEditar={props.podeEditar}
            onExcluir={props.onExcluir}
          />
        ))}
      </div>
    </>
  );
}

function TabelaHistorico({
  linhas,
  hoje,
  climaPorData,
  fotos,
  podeEditar,
  onExcluir,
}: Props) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-stone-200 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-stone-500">
          <th className="px-3 py-2 font-medium">Produto</th>
          <th className="px-3 py-2 font-medium">Produção</th>
          <th className="px-3 py-2 font-medium">Situação</th>
          <th className="px-3 py-2 text-right font-medium">Dias</th>
          <th className="px-3 py-2 font-medium">Clima</th>
          <th className="px-3 py-2"><span className="sr-only">Ações</span></th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((pacote) => (
          <LinhaTabela
            key={pacote.id}
            pacote={pacote}
            hoje={hoje}
            climaPorData={climaPorData}
            fotos={fotos}
            podeEditar={podeEditar}
            onExcluir={onExcluir}
          />
        ))}
      </tbody>
    </table>
  );
}

function LinhaTabela({
  pacote,
  hoje,
  climaPorData,
  fotos,
  podeEditar,
  onExcluir,
}: {
  pacote: PacoteTela;
} & Omit<Props, 'linhas'>) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, hoje, climaPorData);
  return (
    <>
      <tr className="border-b border-stone-100 even:bg-stone-50 hover:bg-amber-50">
        <td className="px-3 py-2 font-medium text-stone-900">{pacote.produtoNome}</td>
        <td className="px-3 py-2 font-mono tabular-nums text-stone-700">{resumo.producao}</td>
        <td className="px-3 py-2 text-stone-700">{resumo.situacao}</td>
        <td className="px-3 py-2 text-right"><CelulaDias dias={resumo.dias} /></td>
        <td className="px-3 py-2"><TextoClima clima={resumo.clima} /></td>
        <td className="px-3 py-2">
          <div className="flex items-center justify-end gap-1">
            {podeEditar ? <BotaoExcluir onClick={() => onExcluir(pacote.id)} /> : null}
            <BotaoOlhadas aberto={aberto} onClick={() => setAberto((valor) => !valor)} />
          </div>
        </td>
      </tr>
      {aberto ? (
        <tr className="border-b border-stone-100">
          <td colSpan={6} className="p-0">
            <ControleMofoHistoricoDetalhe pacote={pacote} fotos={fotos} />
          </td>
        </tr>
      ) : null}
    </>
  );
}

function CartaoHistorico({
  pacote,
  hoje,
  climaPorData,
  fotos,
  podeEditar,
  onExcluir,
}: {
  pacote: PacoteTela;
} & Omit<Props, 'linhas'>) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, hoje, climaPorData);
  return (
    <article className="border-b border-stone-100 even:bg-stone-50">
      <div className="flex items-start">
        <button
          type="button"
          className={`${ANEL_FOCO} flex min-h-11 min-w-0 flex-1 flex-col gap-1 px-4 py-3 text-left hover:bg-amber-50`}
          aria-expanded={aberto}
          onClick={() => setAberto((valor) => !valor)}
        >
          <span className="font-medium text-stone-900">{pacote.produtoNome}</span>
          <span className="font-mono text-sm tabular-nums text-stone-700">{resumo.producao}</span>
          <span className="text-sm text-stone-700">{resumo.situacao}</span>
          <span className="text-sm text-stone-700">
            Dias <CelulaDias dias={resumo.dias} />
          </span>
          <TextoClima clima={resumo.clima} />
        </button>
        {podeEditar ? (
          <div className="px-2 pt-2">
            <BotaoExcluir onClick={() => onExcluir(pacote.id)} />
          </div>
        ) : null}
      </div>
      {aberto ? <ControleMofoHistoricoDetalhe pacote={pacote} fotos={fotos} /> : null}
    </article>
  );
}

function resumoDe(pacote: PacoteTela, hoje: string, climaPorData: Record<string, ClimaDiaTela>): ResumoLinha {
  return {
    producao: formatISODateBr(pacote.dataProducao),
    situacao: ROTULO_SITUACAO[pacote.situacao],
    dias: controleMofoApresentacao.diasHistorico(pacote.situacao, pacote.dataProducao, pacote.dataMofo, hoje),
    clima: controleMofoApresentacao.rotuloClima(climaPorData[pacote.dataProducao]),
  };
}

function BotaoExcluir({ onClick }: { onClick: () => void }) {
  return (
    <IconButton
      icon="delete"
      label="Excluir pacote"
      size="lg"
      className={ANEL_FOCO}
      onClick={onClick}
    />
  );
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

function CelulaDias({ dias }: { dias: number | null }) {
  if (dias == null) return null;
  return <span className="font-mono tabular-nums text-stone-800">{dias}</span>;
}

function TextoClima({ clima }: { clima: string }) {
  const sem = clima === 'sem clima';
  return <span className={sem ? 'text-stone-500' : 'text-stone-800'}>{clima}</span>;
}
