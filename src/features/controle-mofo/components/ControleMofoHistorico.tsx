'use client';

import { useMemo, useState } from 'react';
import { IconButton } from '@/components/ui/IconButton';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ROTULO_TIPO_NAO_CONFORMIDADE } from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import type { SituacaoPacote } from '@/domain/controle-mofo/controle-mofo-fila';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import {
  FILTRO_HISTORICO_VAZIO,
  type AvisoMofo,
  type ClimaDiaTela,
  type ControleMofoTelaDados,
  type FiltroHistoricoMofo,
  type PacoteMofoAcoes,
  type PacoteTela,
} from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoHistoricoCorrecoes } from './ControleMofoHistoricoCorrecoes';
import { ControleMofoHistoricoDetalhe } from './ControleMofoHistoricoDetalhe';
import {
  FotoNaoConformidade,
  MenuHistorico,
  NomeComFoto,
  type CorrecoesHistorico,
} from './ControleMofoHistoricoMenu';
import {
  ControleMofoHistoricoFiltro,
  mesmoFiltro,
  opcoesProduto,
} from './ControleMofoHistoricoFiltro';

type ResumoLinha = {
  producao: string;
  tipo: string | null;
  dias: number | null;
  clima: string;
};

const VAZIO_POR_SITUACAO: Record<SituacaoPacote, string> = {
  em_observacao: 'Nenhum pacote em observação.',
  mofou: 'Nenhum pacote não conforme.',
  encerrado: 'Nenhum pacote encerrado.',
};

export function ControleMofoHistorico({
  tela,
  situacao,
  titulo,
  onAviso,
  onEditar,
  onExcluir,
}: {
  tela: ControleMofoTelaDados;
  situacao: SituacaoPacote;
  titulo: string;
  onAviso: AvisoMofo;
} & PacoteMofoAcoes) {
  const [filtro, setFiltro] = useState<FiltroHistoricoMofo>(FILTRO_HISTORICO_VAZIO);
  const [corrigindo, setCorrigindo] = useState<PacoteTela | null>(null);
  const [desfazendo, setDesfazendo] = useState<PacoteTela | null>(null);
  const [reabrindo, setReabrindo] = useState<PacoteTela | null>(null);
  const correcoes: CorrecoesHistorico = {
    onCorrigir: setCorrigindo,
    onDesfazer: setDesfazendo,
    onReabrir: setReabrindo,
  };
  const daSituacao = useMemo(
    () => tela.pacotes.filter((pacote) => pacote.situacao === situacao),
    [tela.pacotes, situacao],
  );
  const produtos = useMemo(() => opcoesProduto(daSituacao), [daSituacao]);
  const linhas = useMemo(() => {
    const filtrados = controleMofoApresentacao.filtrarHistorico(tela.pacotes, situacao, filtro);
    return [...filtrados].sort(
      (a, b) => b.dataProducao.localeCompare(a.dataProducao) || b.criadoEm.localeCompare(a.criadoEm),
    );
  }, [tela.pacotes, situacao, filtro]);
  const filtroAtivo = filtro !== FILTRO_HISTORICO_VAZIO && !mesmoFiltro(filtro, FILTRO_HISTORICO_VAZIO);

  return (
    <section className="rounded-xl border border-stone-200 bg-white shadow-control" aria-label={titulo}>
      <header className="flex min-h-11 items-center border-b border-stone-100 px-4 py-3">
        <h2 className="font-semibold text-stone-900">{titulo}</h2>
      </header>
      {daSituacao.length > 0 ? (
        <ControleMofoHistoricoFiltro
          filtro={filtro}
          produtos={produtos}
          filtroAtivo={filtroAtivo}
          mostrarTipo={situacao === 'mofou'}
          onChange={setFiltro}
        />
      ) : null}
      {linhas.length === 0 ? (
        <p className="px-4 py-8 text-sm text-stone-500">
          {filtroAtivo ? 'Nenhum pacote nesse filtro.' : VAZIO_POR_SITUACAO[situacao]}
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
              correcoes={correcoes}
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
                correcoes={correcoes}
                onEditar={onEditar}
                onExcluir={onExcluir}
              />
            ))}
          </div>
        </>
      )}
      <ControleMofoHistoricoCorrecoes
        corrigindo={corrigindo}
        desfazendo={desfazendo}
        reabrindo={reabrindo}
        hoje={tela.hoje}
        fotos={tela.fotos}
        onAviso={onAviso}
        onFecharCorrigir={() => setCorrigindo(null)}
        onFecharDesfazer={() => setDesfazendo(null)}
        onFecharReabrir={() => setReabrindo(null)}
      />
    </section>
  );
}

function resumoDe(pacote: PacoteTela, hoje: string, climaPorData: Record<string, ClimaDiaTela>): ResumoLinha {
  return {
    producao: formatISODateBr(pacote.dataProducao),
    tipo: rotuloTipo(pacote),
    dias: controleMofoApresentacao.diasHistorico(pacote.situacao, pacote.dataProducao, pacote.dataMofo, hoje),
    clima: controleMofoApresentacao.rotuloClima(climaPorData[pacote.dataProducao]),
  };
}

function TabelaHistorico({
  linhas,
  hoje,
  climaPorData,
  fotos,
  podeEditar,
  correcoes,
  onEditar,
  onExcluir,
}: {
  linhas: PacoteTela[];
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
  correcoes: CorrecoesHistorico;
} & PacoteMofoAcoes) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-stone-200 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-stone-500">
          <th className="px-3 py-2 font-medium">Produto</th>
          <th className="px-3 py-2 font-medium">Produção</th>
          <th className="px-3 py-2 font-medium">Tipo</th>
          <th className="px-3 py-2 text-right font-medium">Dias</th>
          <th className="px-3 py-2 font-medium">Clima</th>
          <th className="px-3 py-2"><span className="sr-only">Olhadas</span></th>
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
            correcoes={correcoes}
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
  correcoes,
  onEditar,
  onExcluir,
}: {
  pacote: PacoteTela;
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
  correcoes: CorrecoesHistorico;
} & PacoteMofoAcoes) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, hoje, climaPorData);
  return (
    <>
      <tr className="border-b border-stone-100 even:bg-stone-50 hover:bg-amber-50">
        <td className="px-3 py-2 font-medium text-stone-900">
          <NomeComFoto pacote={pacote} fotos={fotos} />
        </td>
        <td className="px-3 py-2 font-mono tabular-nums text-stone-700">{resumo.producao}</td>
        <td className="px-3 py-2 text-stone-700">{resumo.tipo}</td>
        <td className="px-3 py-2 text-right"><CelulaDias dias={resumo.dias} /></td>
        <td className="px-3 py-2"><TextoClima clima={resumo.clima} /></td>
        <td className="px-3 py-2">
          <BotaoOlhadas aberto={aberto} onClick={() => setAberto((valor) => !valor)} />
        </td>
        <td className="px-3 py-2">
          <MenuHistorico
            pacote={pacote}
            fotos={fotos}
            podeEditar={podeEditar}
            correcoes={correcoes}
            onEditar={onEditar}
            onExcluir={onExcluir}
          />
        </td>
      </tr>
      {aberto ? (
        <tr className="border-b border-stone-100">
          <td colSpan={7} className="p-0">
            <ControleMofoHistoricoDetalhe pacote={pacote} />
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
  correcoes,
  onEditar,
  onExcluir,
}: {
  pacote: PacoteTela;
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
  podeEditar: boolean;
  correcoes: CorrecoesHistorico;
} & PacoteMofoAcoes) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, hoje, climaPorData);
  return (
    <article className="border-b border-stone-100 even:bg-stone-50">
      <div className="flex items-start gap-2 px-4 py-3">
        <FotoNaoConformidade pacote={pacote} fotos={fotos} />
        <button
          type="button"
          className={`${ANEL_FOCO} flex min-h-11 min-w-0 flex-1 flex-col gap-1 text-left hover:bg-amber-50`}
          aria-expanded={aberto}
          onClick={() => setAberto((valor) => !valor)}
        >
          <span className="font-medium text-stone-900">{pacote.produtoNome}</span>
          <span className="font-mono text-sm tabular-nums text-stone-700">{resumo.producao}</span>
          {resumo.tipo ? <span className="text-sm text-stone-700">{resumo.tipo}</span> : null}
          <span className="text-sm text-stone-700">
            Dias <CelulaDias dias={resumo.dias} />
          </span>
          <TextoClima clima={resumo.clima} />
        </button>
        <MenuHistorico
          pacote={pacote}
          fotos={fotos}
          podeEditar={podeEditar}
          correcoes={correcoes}
          onEditar={onEditar}
          onExcluir={onExcluir}
        />
      </div>
      {aberto ? <ControleMofoHistoricoDetalhe pacote={pacote} /> : null}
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
