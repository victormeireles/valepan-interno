'use client';

import { useState } from 'react';
import { diasInclusivos } from '@/domain/evolucao-producao/evolucao-calendario';
import type { FuroRendimento } from '@/domain/evolucao-producao/furo-rendimento';
import type { EvolucaoPainel, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { EvolucaoCabecalho } from './EvolucaoCabecalho';
import { EvolucaoFluxoCartoes } from './EvolucaoFluxoCartoes';
import { EvolucaoEsqueleto } from './EvolucaoEsqueleto';
import { EvolucaoFiltros } from './EvolucaoFiltros';
import { EvolucaoGraficoSemanal } from './EvolucaoGraficoSemanal';
import { EvolucaoFuros } from './EvolucaoFuros';
import type { AbaEvolucao, LeituraVolume } from './evolucao-url';
import { useEvolucaoPainel } from './use-evolucao-painel';
import { useFurosRendimento } from './use-furos-rendimento';

export function EvolucaoProducaoPainel() {
  const estado = useEvolucaoPainel();
  const furos = useFurosRendimento(estado.aba, estado.filtro);
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const fecharFiltros = () => setFiltrosAbertos(false);
  return (
    <div className="space-y-4">
      <EvolucaoCabecalho
        painel={estado.painel}
        filtro={estado.filtro}
        aba={estado.aba}
        unidade={estado.unidade}
        leitura={estado.leitura}
        filtrosAbertos={filtrosAbertos}
        onAba={estado.escolherAba}
        onUnidade={estado.escolherUnidade}
        onLeitura={estado.escolherLeitura}
        onAlternarFiltros={() => setFiltrosAbertos((aberto) => !aberto)}
      />
      <Avisos painel={estado.painel} />
      <EvolucaoFiltros
        painel={estado.painel}
        filtro={estado.filtro}
        aberto={filtrosAbertos}
        onChange={estado.setFiltro}
        onAplicar={(filtro) => {
          estado.aplicar(filtro);
          fecharFiltros();
        }}
        onMtd={() => {
          estado.mesAteOntem();
          fecharFiltros();
        }}
        carregando={estado.carregando}
      />
      {estado.erro ? <Erro mensagem={estado.erro} onRepetir={estado.repetir} /> : null}
      {estado.carregando && estado.painel ? (
        <p role="status" className="text-sm text-stone-600">Lendo as últimas 12 semanas</p>
      ) : null}
      {estado.painel ? (
        <Conteudo
          painel={estado.painel}
          aba={estado.aba}
          unidade={estado.unidade}
          leitura={estado.leitura}
          semana={estado.semana}
          onSemana={estado.escolherSemana}
          furos={furos.furos}
          erroFuros={furos.erro}
          onRepetirFuros={furos.repetir}
        />
      ) : estado.carregando ? (
        <EvolucaoEsqueleto />
      ) : null}
    </div>
  );
}

function Avisos({ painel }: { painel: EvolucaoPainel | null }) {
  if (!painel?.avisoRecorte && !painel?.avisoSku) return null;
  return (
    <div className="space-y-1 text-sm text-amber-800">
      {painel.avisoRecorte ? <p>{painel.avisoRecorte}</p> : null}
      {painel.avisoSku ? <p>{painel.avisoSku}</p> : null}
    </div>
  );
}

function Erro({ mensagem, onRepetir }: { mensagem: string; onRepetir: () => void }) {
  const validacao = mensagem.startsWith('Informe');
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <p>{mensagem}</p>
      {validacao ? null : (
        <button
          type="button"
          className="mt-2 min-h-11 cursor-pointer font-medium underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
          onClick={onRepetir}
        >
          Tentar de novo
        </button>
      )}
    </div>
  );
}

function Conteudo({
  painel,
  aba,
  unidade,
  leitura,
  semana,
  onSemana,
  furos,
  erroFuros,
  onRepetirFuros,
}: {
  painel: EvolucaoPainel;
  aba: AbaEvolucao;
  unidade: UnidadePainel;
  leitura: LeituraVolume;
  semana: string | null;
  onSemana: (inicio: string) => void;
  furos: FuroRendimento[] | null;
  erroFuros: string | null;
  onRepetirFuros: () => void;
}) {
  const semanaAtual = painel.volume.semanas.find((item) => item.parcial)?.inicio ?? null;
  const semanaAtiva = semana && painel.volume.dias[semana] ? semana : semanaAtual;
  const dias = semanaAtiva ? painel.volume.dias[semanaAtiva] : [];

  if (aba === 'volume') {
    return (
      <Volume
        painel={painel}
        unidade={unidade}
        leitura={leitura}
        semanaAtiva={semanaAtiva}
        dias={dias}
        onSemana={onSemana}
      />
    );
  }
  return <EvolucaoFuros furos={furos} erro={erroFuros} unidade={unidade} onRepetir={onRepetirFuros} />;
}

function Volume({
  painel,
  unidade,
  leitura,
  semanaAtiva,
  dias,
  onSemana,
}: {
  painel: EvolucaoPainel;
  unidade: UnidadePainel;
  leitura: LeituraVolume;
  semanaAtiva: string | null;
  dias: EvolucaoPainel['volume']['dias'][string];
  onSemana: (inicio: string) => void;
}) {
  return (
    <div className="space-y-4">
      <EvolucaoFluxoCartoes
        atual={painel.pedido}
        anterior={painel.pedidoAnterior}
        unidade={unidade}
        leitura={leitura}
        diasAtual={diasInclusivos(painel.inicio, painel.fim)}
        diasAnterior={diasInclusivos(painel.inicioAnterior, painel.fimAnterior)}
      />
      <EvolucaoGraficoSemanal
        semanas={painel.volume.semanas}
        selecionada={semanaAtiva}
        dias={dias}
        diasPorSemana={painel.volume.dias}
        gaps={painel.pedidoPorDia}
        origens={painel.volume.embalagemPorDia}
        unidade={unidade}
        leitura={leitura}
        onSelect={onSemana}
      />
    </div>
  );
}
