'use client';

import { useMemo, useState } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ROTULO_TIPO_NAO_CONFORMIDADE } from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import {
  ANEL_FOCO,
  ROTULO_SITUACAO,
  controleMofoApresentacao,
} from '@/features/controle-mofo/controle-mofo-apresentacao';
import {
  FILTRO_HISTORICO_VAZIO,
  type ClimaDiaTela,
  type ControleMofoTelaDados,
  type FiltroHistoricoMofo,
  type PacoteMofoAcoes,
  type PacoteTela,
} from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoHistoricoDetalhe } from './ControleMofoHistoricoDetalhe';
import {
  ControleMofoHistoricoFiltro,
  mesmoFiltro,
  opcoesProduto,
} from './ControleMofoHistoricoFiltro';
import { ControleMofoPacoteMenu } from './ControleMofoPacoteMenu';

type ResumoLinha = {
  producao: string;
  situacao: string;
  tipo: string | null;
  dias: number | null;
  clima: string;
};

export function ControleMofoHistorico({
  tela,
  onEditar,
  onExcluir,
}: { tela: ControleMofoTelaDados } & PacoteMofoAcoes) {
  const [filtro, setFiltro] = useState<FiltroHistoricoMofo>(FILTRO_HISTORICO_VAZIO);
  const produtos = useMemo(() => opcoesProduto(tela.pacotes), [tela.pacotes]);
  const linhas = useMemo(() => {
    const filtrados = controleMofoApresentacao.filtrarHistorico(tela.pacotes, filtro);
    return [...filtrados].sort(
      (a, b) => b.dataProducao.localeCompare(a.dataProducao) || b.criadoEm.localeCompare(a.criadoEm),
    );
  }, [tela.pacotes, filtro]);
  const filtroAtivo = filtro !== FILTRO_HISTORICO_VAZIO && !mesmoFiltro(filtro, FILTRO_HISTORICO_VAZIO);

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-control" aria-label="Histórico">
      <header className="flex min-h-11 items-center border-b border-stone-100 px-4 py-3">
        <h2 className="font-semibold text-stone-900">Histórico</h2>
      </header>
      {tela.pacotes.length > 0 ? (
        <ControleMofoHistoricoFiltro
          filtro={filtro}
          produtos={produtos}
          filtroAtivo={filtroAtivo}
          onChange={setFiltro}
        />
      ) : null}
      {linhas.length === 0 ? (
        <p className="px-4 py-8 text-sm text-stone-500">
          {textoHistoricoVazio(tela.pacotes.length > 0, filtroAtivo)}
        </p>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <TabelaHistorico
              linhas={linhas}
              hoje={tela.hoje}
              climaPorData={tela.climaPorData}
              fotos={tela.fotos}
              podeEditar={tela.podeEditar}
              onEditar={onEditar}
              onExcluir={onExcluir}
            />
          </div>
          <div className="md:hidden">
            {linhas.map((pacote) => (
              <CartaoHistorico
                key={pacote.id}
                pacote={pacote}
                hoje={tela.hoje}
                climaPorData={tela.climaPorData}
                fotos={tela.fotos}
                podeEditar={tela.podeEditar}
                onEditar={onEditar}
                onExcluir={onExcluir}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function resumoDe(pacote: PacoteTela, hoje: string, climaPorData: Record<string, ClimaDiaTela>): ResumoLinha {
  return {
    producao: formatISODateBr(pacote.dataProducao),
    situacao: ROTULO_SITUACAO[pacote.situacao],
    tipo: rotuloTipo(pacote),
    dias: controleMofoApresentacao.diasHistorico(pacote.situacao, pacote.dataProducao, pacote.dataMofo, hoje),
    clima: controleMofoApresentacao.rotuloClima(climaPorData[pacote.dataProducao]),
  };
}

function textoHistoricoVazio(temPacote: boolean, filtroAtivo: boolean): string {
  if (!temPacote) return 'Nenhum pacote no histórico.';
  if (filtroAtivo) return 'Nenhum pacote nesse filtro.';
  return 'Nenhum pacote não conforme ou encerrado.';
}

function TabelaHistorico({
  linhas,
  hoje,
  climaPorData,
  fotos,
  podeEditar,
  onEditar,
  onExcluir,
}: {
  linhas: PacoteTela[];
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
} & PacoteMofoAcoes) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-stone-200 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-stone-500">
          <th className="px-3 py-2 font-medium">Produto</th>
          <th className="px-3 py-2 font-medium">Produção</th>
          <th className="px-3 py-2 font-medium">Situação</th>
          <th className="px-3 py-2 font-medium">Tipo</th>
          <th className="px-3 py-2 text-right font-medium">Dias</th>
          <th className="px-3 py-2 font-medium">Clima</th>
          <th className="px-3 py-2"><span className="sr-only">Olhadas</span></th>
          {podeEditar ? <th className="px-3 py-2"><span className="sr-only">Ações</span></th> : null}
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
            onEditar={onEditar}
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
  onEditar,
  onExcluir,
}: {
  pacote: PacoteTela;
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
} & PacoteMofoAcoes) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, hoje, climaPorData);
  return (
    <>
      <tr className="border-b border-stone-100 even:bg-stone-50 hover:bg-amber-50">
        <td className="px-3 py-2 font-medium text-stone-900">{pacote.produtoNome}</td>
        <td className="px-3 py-2 font-mono tabular-nums text-stone-700">{resumo.producao}</td>
        <td className="px-3 py-2 text-stone-700">{resumo.situacao}</td>
        <td className="px-3 py-2 text-stone-700">{resumo.tipo}</td>
        <td className="px-3 py-2 text-right"><CelulaDias dias={resumo.dias} /></td>
        <td className="px-3 py-2"><TextoClima clima={resumo.clima} /></td>
        <td className="px-3 py-2">
          <BotaoOlhadas aberto={aberto} onClick={() => setAberto((valor) => !valor)} />
        </td>
        {podeEditar ? (
          <td className="px-3 py-2">
            <ControleMofoPacoteMenu
              rotulo={pacote.produtoNome}
              onEditar={() => onEditar(pacote)}
              onExcluir={() => onExcluir(pacote)}
            />
          </td>
        ) : null}
      </tr>
      {aberto ? (
        <tr className="border-b border-stone-100">
          <td colSpan={podeEditar ? 8 : 7} className="p-0">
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
  onEditar,
  onExcluir,
}: {
  pacote: PacoteTela;
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
} & PacoteMofoAcoes) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, hoje, climaPorData);
  return (
    <article className="border-b border-stone-100 even:bg-stone-50">
      <div className="flex items-start gap-1">
        <button
          type="button"
          className={`${ANEL_FOCO} flex min-h-11 min-w-0 flex-1 flex-col gap-1 px-4 py-3 text-left hover:bg-amber-50`}
          aria-expanded={aberto}
          onClick={() => setAberto((valor) => !valor)}
        >
          <span className="font-medium text-stone-900">{pacote.produtoNome}</span>
          <span className="font-mono text-sm tabular-nums text-stone-700">{resumo.producao}</span>
          <span className="text-sm text-stone-700">{resumo.situacao}</span>
          {resumo.tipo ? <span className="text-sm text-stone-700">{resumo.tipo}</span> : null}
          <span className="text-sm text-stone-700">
            Dias <CelulaDias dias={resumo.dias} />
          </span>
          <TextoClima clima={resumo.clima} />
        </button>
        {podeEditar ? (
          <div className="shrink-0 px-2 py-2">
            <ControleMofoPacoteMenu
              rotulo={pacote.produtoNome}
              onEditar={() => onEditar(pacote)}
              onExcluir={() => onExcluir(pacote)}
            />
          </div>
        ) : null}
      </div>
      {aberto ? <ControleMofoHistoricoDetalhe pacote={pacote} fotos={fotos} /> : null}
    </article>
  );
}

function rotuloTipo(pacote: PacoteTela): string | null {
  if (pacote.situacao !== 'mofou' || !pacote.naoConformidadeTipo) return null;
  return ROTULO_TIPO_NAO_CONFORMIDADE[pacote.naoConformidadeTipo];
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
