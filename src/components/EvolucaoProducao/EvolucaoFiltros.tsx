'use client';

import { useState } from 'react';
import type { EvolucaoPainel, OpcaoFiltro } from '@/domain/evolucao-producao/evolucao-tipos';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { EvolucaoDataCampo } from './EvolucaoDataCampo';
import { isoParaBr } from './evolucao-data-br';
import type { FiltroEvolucaoLocal } from './evolucao-url';

type Props = {
  painel: EvolucaoPainel | null;
  filtro: FiltroEvolucaoLocal;
  aberto: boolean;
  onChange: (filtro: FiltroEvolucaoLocal) => void;
  onAplicar: (filtro: FiltroEvolucaoLocal) => void;
  onMtd: () => void;
  carregando: boolean;
};

export function rotuloFiltroEvolucao(filtro: FiltroEvolucaoLocal, painel: EvolucaoPainel | null): string {
  return resumoFiltro(filtro, painel);
}

export function EvolucaoFiltros({ painel, filtro, aberto, onChange, onAplicar, onMtd, carregando }: Props) {
  const [deInvalida, setDeInvalida] = useState(false);
  const [ateInvalida, setAteInvalida] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const produtos = produtosDaFamilia(painel?.produtos ?? [], filtro.familiaId);

  function aplicar() {
    if (deInvalida || ateInvalida) {
      setErro('Use dd/mm/aaaa nas duas datas.');
      return;
    }
    if (Boolean(filtro.inicio) !== Boolean(filtro.fim)) {
      setErro('Informe o início e o fim do período.');
      return;
    }
    setErro(null);
    onAplicar(filtro);
  }

  if (!aberto) return null;

  return (
    <section className="rounded-xl border border-stone-200 bg-white px-4 py-4 shadow-sm">
      <div className="space-y-3">
          <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <EvolucaoDataCampo
              label="De"
              valorIso={filtro.inicio}
              onInvalida={setDeInvalida}
              onChange={(inicio) => onChange({ ...filtro, inicio })}
            />
            <EvolucaoDataCampo
              label="Até"
              valorIso={filtro.fim}
              onInvalida={setAteInvalida}
              onChange={(fim) => onChange({ ...filtro, fim })}
            />
            <Select
              label="Família"
              value={filtro.familiaId}
              options={opcoesFamilia(painel)}
              onChange={(event) => onChange({ ...filtro, familiaId: event.target.value, produtoId: '' })}
            />
            <Select
              label="Produto"
              value={filtro.produtoId}
              options={[{ value: '', label: 'Todos' }, ...produtos.map((item) => ({ value: item.id, label: item.nome }))]}
              onChange={(event) => onChange({ ...filtro, produtoId: event.target.value })}
            />
            <Button type="button" size="lg" onClick={aplicar} disabled={carregando}>
              Aplicar
            </Button>
            <Button type="button" size="lg" variant="secondary" onClick={onMtd} disabled={carregando}>
              Mês até ontem
            </Button>
          </div>
          {erro ? <p className="text-sm text-rose-800">{erro}</p> : null}
        </div>
    </section>
  );
}

function opcoesFamilia(painel: EvolucaoPainel | null) {
  return [{ value: '', label: 'Fábrica inteira' }, ...(painel?.familias ?? []).map((item) => ({ value: item.id, label: item.nome }))];
}

function produtosDaFamilia(produtos: OpcaoFiltro[], familiaId: string): OpcaoFiltro[] {
  if (!familiaId) return produtos;
  return produtos.filter((produto) => produto.familiaId === familiaId);
}

function resumoFiltro(filtro: FiltroEvolucaoLocal, painel: EvolucaoPainel | null): string {
  const periodo =
    filtro.inicio && filtro.fim ? `${isoParaBr(filtro.inicio)} – ${isoParaBr(filtro.fim)}` : 'Mês até ontem';
  const familia = painel?.familias.find((item) => item.id === filtro.familiaId)?.nome;
  const produto = painel?.produtos.find((item) => item.id === filtro.produtoId)?.nome;
  return [periodo, filtro.familiaId ? familia : null, produto].filter(Boolean).join(' · ');
}
