'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ControleMofoDataCampo } from './ControleMofoDataCampo';
import { IconButton } from '@/components/ui/IconButton';
import { Select } from '@/components/ui/Select';
import { formatISODateBr } from '@/lib/utils/date-utils';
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
  type PacoteTela,
  type ProdutoMofoOpcao,
} from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoHistoricoDetalhe } from './ControleMofoHistoricoDetalhe';

type ResumoLinha = {
  producao: string;
  situacao: string;
  dias: number | null;
  clima: string;
};

export function ControleMofoHistorico({ tela }: { tela: ControleMofoTelaDados }) {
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
        <FiltroHistoricoPainel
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
            <TabelaHistorico linhas={linhas} hoje={tela.hoje} climaPorData={tela.climaPorData} fotos={tela.fotos} />
          </div>
          <div className="md:hidden">
            {linhas.map((pacote) => (
              <CartaoHistorico
                key={pacote.id}
                pacote={pacote}
                hoje={tela.hoje}
                climaPorData={tela.climaPorData}
                fotos={tela.fotos}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function mesmoFiltro(a: FiltroHistoricoMofo, b: FiltroHistoricoMofo): boolean {
  return a.situacao === b.situacao && a.produtoId === b.produtoId && a.de === b.de && a.ate === b.ate;
}

function opcoesProduto(pacotes: PacoteTela[]): ProdutoMofoOpcao[] {
  const mapa = new Map<string, string>();
  for (const pacote of pacotes) mapa.set(pacote.produtoId, pacote.produtoNome);
  return [...mapa.entries()]
    .map(([id, nome]) => ({ id, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

function resumoDe(pacote: PacoteTela, hoje: string, climaPorData: Record<string, ClimaDiaTela>): ResumoLinha {
  return {
    producao: formatISODateBr(pacote.dataProducao),
    situacao: ROTULO_SITUACAO[pacote.situacao],
    dias: controleMofoApresentacao.diasHistorico(pacote.situacao, pacote.dataProducao, pacote.dataMofo, hoje),
    clima: controleMofoApresentacao.rotuloClima(climaPorData[pacote.dataProducao]),
  };
}

function textoHistoricoVazio(temPacote: boolean, filtroAtivo: boolean): string {
  if (!temPacote) return 'Nenhum pacote no histórico.';
  if (filtroAtivo) return 'Nenhum pacote nesse filtro.';
  return 'Nenhum pacote mofado ou encerrado.';
}

function FiltroHistoricoPainel({
  filtro,
  produtos,
  filtroAtivo,
  onChange,
}: {
  filtro: FiltroHistoricoMofo;
  produtos: ProdutoMofoOpcao[];
  filtroAtivo: boolean;
  onChange: (filtro: FiltroHistoricoMofo) => void;
}) {
  const [aberto, setAberto] = useState(filtroAtivo);
  return (
    <div className="border-b border-stone-100 p-4">
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className={ANEL_FOCO}
        icon="filter_list"
        aria-expanded={aberto}
        onClick={() => setAberto((valor) => !valor)}
      >
        {aberto ? 'Ocultar filtros' : 'Filtrar'}
      </Button>
      {aberto ? (
        <div className="mt-3">
          <FiltrosHistorico filtro={filtro} produtos={produtos} filtroAtivo={filtroAtivo} onChange={onChange} />
        </div>
      ) : null}
    </div>
  );
}

function FiltrosHistorico({
  filtro,
  produtos,
  filtroAtivo,
  onChange,
}: {
  filtro: FiltroHistoricoMofo;
  produtos: ProdutoMofoOpcao[];
  filtroAtivo: boolean;
  onChange: (filtro: FiltroHistoricoMofo) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Select
        label="Situação"
        value={filtro.situacao}
        onChange={(event) => onChange({ ...filtro, situacao: event.target.value as FiltroHistoricoMofo['situacao'] })}
        options={[
          { value: 'fechados', label: 'Mofou e encerrado' },
          { value: '', label: 'Todas' },
          { value: 'mofou', label: 'Mofou' },
          { value: 'encerrado', label: 'Encerrado' },
          { value: 'em_observacao', label: 'Em observação' },
        ]}
      />
      <Select
        label="Produto"
        value={filtro.produtoId}
        onChange={(event) => onChange({ ...filtro, produtoId: event.target.value })}
        options={[{ value: '', label: 'Todos' }, ...produtos.map((produto) => ({ value: produto.id, label: produto.nome }))]}
      />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Produção de
        <ControleMofoDataCampo value={filtro.de} onChange={(de) => onChange({ ...filtro, de })} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Produção até
        <ControleMofoDataCampo value={filtro.ate} onChange={(ate) => onChange({ ...filtro, ate })} />
      </label>
      {filtroAtivo ? (
        <div className="sm:col-span-2 lg:col-span-4">
          <Button type="button" variant="secondary" size="lg" className={ANEL_FOCO} onClick={() => onChange(FILTRO_HISTORICO_VAZIO)}>
            Limpar filtros
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function TabelaHistorico({
  linhas,
  hoje,
  climaPorData,
  fotos,
}: {
  linhas: PacoteTela[];
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
}) {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr className="border-b border-stone-200 text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-stone-500">
          <th className="px-3 py-2 font-medium">Produto</th>
          <th className="px-3 py-2 font-medium">Produção</th>
          <th className="px-3 py-2 font-medium">Situação</th>
          <th className="px-3 py-2 text-right font-medium">Dias</th>
          <th className="px-3 py-2 font-medium">Clima</th>
          <th className="px-3 py-2"><span className="sr-only">Olhadas</span></th>
        </tr>
      </thead>
      <tbody>
        {linhas.map((pacote) => (
          <LinhaTabela key={pacote.id} pacote={pacote} hoje={hoje} climaPorData={climaPorData} fotos={fotos} />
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
}: {
  pacote: PacoteTela;
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
}) {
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
          <BotaoOlhadas aberto={aberto} onClick={() => setAberto((valor) => !valor)} />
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
}: {
  pacote: PacoteTela;
  hoje: string;
  climaPorData: Record<string, ClimaDiaTela>;
  fotos: Record<string, string>;
}) {
  const [aberto, setAberto] = useState(false);
  const resumo = resumoDe(pacote, hoje, climaPorData);
  return (
    <article className="border-b border-stone-100 even:bg-stone-50">
      <button
        type="button"
        className={`${ANEL_FOCO} flex min-h-11 w-full flex-col gap-1 px-4 py-3 text-left hover:bg-amber-50`}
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
      {aberto ? <ControleMofoHistoricoDetalhe pacote={pacote} fotos={fotos} /> : null}
    </article>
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
