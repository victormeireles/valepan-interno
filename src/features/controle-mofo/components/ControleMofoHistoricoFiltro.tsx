'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import {
  ROTULO_TIPO_NAO_CONFORMIDADE,
  TIPOS_NAO_CONFORMIDADE,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import {
  FILTRO_HISTORICO_VAZIO,
  type FiltroHistoricoMofo,
  type PacoteTela,
  type ProdutoMofoOpcao,
} from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDataCampo } from './ControleMofoDataCampo';

export function mesmoFiltro(a: FiltroHistoricoMofo, b: FiltroHistoricoMofo): boolean {
  return (
    a.situacao === b.situacao
    && a.tipo === b.tipo
    && a.produtoId === b.produtoId
    && a.de === b.de
    && a.ate === b.ate
  );
}

export function opcoesProduto(pacotes: PacoteTela[]): ProdutoMofoOpcao[] {
  const mapa = new Map<string, string>();
  for (const pacote of pacotes) mapa.set(pacote.produtoId, pacote.produtoNome);
  return [...mapa.entries()]
    .map(([id, nome]) => ({ id, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function ControleMofoHistoricoFiltro({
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
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      <Select
        label="Situação"
        value={filtro.situacao}
        onChange={(event) => onChange({ ...filtro, situacao: event.target.value as FiltroHistoricoMofo['situacao'] })}
        options={[
          { value: 'fechados', label: 'Não conforme e encerrado' },
          { value: '', label: 'Todas' },
          { value: 'mofou', label: 'Não conforme' },
          { value: 'encerrado', label: 'Encerrado' },
          { value: 'em_observacao', label: 'Em observação' },
        ]}
      />
      <Select
        label="Tipo"
        value={filtro.tipo}
        onChange={(event) => onChange({ ...filtro, tipo: event.target.value as FiltroHistoricoMofo['tipo'] })}
        options={[
          { value: '', label: 'Todos' },
          ...TIPOS_NAO_CONFORMIDADE.map((tipo) => ({
            value: tipo,
            label: ROTULO_TIPO_NAO_CONFORMIDADE[tipo],
          })),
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
        <div className="col-span-full">
          <Button type="button" variant="secondary" size="lg" className={ANEL_FOCO} onClick={() => onChange(FILTRO_HISTORICO_VAZIO)}>
            Limpar filtros
          </Button>
        </div>
      ) : null}
    </div>
  );
}
