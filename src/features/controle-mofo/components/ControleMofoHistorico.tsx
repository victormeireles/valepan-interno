'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ControleMofoDataCampo } from './ControleMofoDataCampo';
import { Select } from '@/components/ui/Select';
import {
  ANEL_FOCO,
  controleMofoApresentacao,
} from '@/features/controle-mofo/controle-mofo-apresentacao';
import {
  FILTRO_HISTORICO_VAZIO,
  type AvisoMofo,
  type ControleMofoTelaDados,
  type FiltroHistoricoMofo,
  type PacoteTela,
  type ProdutoMofoOpcao,
} from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoExcluirDialogo } from './ControleMofoExcluirForm';
import { ControleMofoHistoricoLista } from './ControleMofoHistoricoLista';

export function ControleMofoHistorico({
  tela,
  onAviso,
}: {
  tela: ControleMofoTelaDados;
  onAviso: AvisoMofo;
}) {
  const [filtro, setFiltro] = useState<FiltroHistoricoMofo>(FILTRO_HISTORICO_VAZIO);
  const [excluirId, setExcluirId] = useState<string | null>(null);
  const produtos = useMemo(() => opcoesProduto(tela.pacotes), [tela.pacotes]);
  const linhas = useMemo(() => {
    const filtrados = controleMofoApresentacao.filtrarHistorico(tela.pacotes, filtro);
    return [...filtrados].sort(
      (a, b) => b.dataProducao.localeCompare(a.dataProducao) || b.criadoEm.localeCompare(a.criadoEm),
    );
  }, [tela.pacotes, filtro]);
  const filtroAtivo = filtro !== FILTRO_HISTORICO_VAZIO && !mesmoFiltro(filtro, FILTRO_HISTORICO_VAZIO);
  const excluir = excluirId ? tela.pacotes.find((pacote) => pacote.id === excluirId) ?? null : null;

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
        <ControleMofoHistoricoLista
          linhas={linhas}
          hoje={tela.hoje}
          climaPorData={tela.climaPorData}
          fotos={tela.fotos}
          podeEditar={tela.podeEditar}
          onExcluir={setExcluirId}
        />
      )}
      <ControleMofoExcluirDialogo
        pacote={excluir}
        onAviso={onAviso}
        onFechar={() => setExcluirId(null)}
      />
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
