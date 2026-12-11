'use client';

import type { CoberturaDoPedido, OrigemEmbalagem, PontoDia, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { EvolucaoSemanaLista } from './EvolucaoSemanaLista';
import { EvolucaoSemanaTabela } from './EvolucaoSemanaTabela';
import { lerLinhaSemana } from './evolucao-semana-linha';
import { useEmbalagemDica } from './use-embalagem-dica';

type Props = {
  rotulo: string;
  parcial: boolean;
  dias: PontoDia[];
  gaps: Record<string, CoberturaDoPedido>;
  origens: Record<string, OrigemEmbalagem>;
  unidade: UnidadePainel;
};

export function EvolucaoDetalheSemana({ rotulo, parcial, dias, gaps, origens, unidade }: Props) {
  const dica = useEmbalagemDica();
  const linhas = dias.map((dia) => lerLinhaSemana(dia, gaps[dia.data], unidade));
  return (
    <div ref={dica.area}>
      <p className="text-sm font-semibold text-stone-900">
        {rotulo}
        {parcial ? <span className="ml-2 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800">Parcial</span> : null}
      </p>
      <EvolucaoSemanaTabela linhas={linhas} origens={origens} unidade={unidade} dica={dica} />
      <EvolucaoSemanaLista linhas={linhas} origens={origens} unidade={unidade} dica={dica} />
    </div>
  );
}
