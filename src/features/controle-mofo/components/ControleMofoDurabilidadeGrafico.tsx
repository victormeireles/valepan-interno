'use client';

import { useMemo } from 'react';
import {
  ControleMofoDurabilidadeSerie,
  type BarraDurabilidade,
  type ColunaDurabilidade,
  type PacoteDurabilidadeEntrada,
} from '@/domain/controle-mofo/controle-mofo-durabilidade-serie';
import { ControleMofoDurabilidadeDetalhe } from '@/features/controle-mofo/controle-mofo-durabilidade-detalhe';
import type { PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDurabilidadeColunas } from './ControleMofoDurabilidadeColunas';
import { ControleMofoDurabilidadeDica } from './ControleMofoDurabilidadeDica';
import { useDurabilidadeDica } from './use-durabilidade-dica';

const serieRegra = new ControleMofoDurabilidadeSerie();
const detalhe = new ControleMofoDurabilidadeDetalhe();

const LEGENDA = [
  { rotulo: 'Ainda conforme', classe: 'border border-dashed border-stone-500 bg-transparent' },
  { rotulo: 'Mofo', classe: 'bg-rose-600' },
  { rotulo: 'Aspecto visual', classe: 'bg-amber-600' },
  { rotulo: 'Outro', classe: 'bg-stone-500' },
] as const;

export function ControleMofoDurabilidadeGrafico({ pacotes, hoje }: { pacotes: PacoteTela[]; hoje: string }) {
  const serie = useMemo(() => serieRegra.montar(pacotes.map(entradaDe), hoje), [pacotes, hoje]);
  const dica = useDurabilidadeDica();
  if (serie.vazia) return <Vazio />;
  const ativo = barraPorId(serie.colunas, dica.ativoId);
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-control" aria-label="Durabilidade · 30 dias">
      <h2 className="text-sm font-semibold tracking-tight text-stone-900">Durabilidade · 30 dias</h2>
      <ControleMofoDurabilidadeColunas
        colunas={serie.colunas}
        escalaMax={serie.escalaMax}
        fixoId={dica.fixoId}
        onAlternar={dica.alternar}
        onHover={dica.aoHover}
      />
      <Legenda />
      {ativo ? <ControleMofoDurabilidadeDica {...detalhe.partes(ativo)} posicao={dica.posicao} /> : null}
    </section>
  );
}

function Vazio() {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-control">
      <p className="text-sm text-stone-600">Nenhum pacote nos últimos 30 dias.</p>
    </section>
  );
}

function Legenda() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
      {LEGENDA.map((item) => (
        <li key={item.rotulo} className="inline-flex items-center gap-2 text-xs text-stone-600">
          <span className={`h-3 w-3 ${item.classe}`} aria-hidden="true" />
          {item.rotulo}
        </li>
      ))}
    </ul>
  );
}

function entradaDe(pacote: PacoteTela): PacoteDurabilidadeEntrada {
  return {
    id: pacote.id,
    produtoNome: pacote.produtoNome,
    dataProducao: pacote.dataProducao,
    criadoEm: pacote.criadoEm,
    situacao: pacote.situacao,
    dataMofo: pacote.dataMofo,
    naoConformidadeTipo: pacote.naoConformidadeTipo,
  };
}

function barraPorId(colunas: ColunaDurabilidade[], id: string | null): BarraDurabilidade | null {
  if (!id) return null;
  for (const coluna of colunas) {
    const barra = coluna.barras.find((item) => item.pacoteId === id);
    if (barra) return barra;
  }
  return null;
}
