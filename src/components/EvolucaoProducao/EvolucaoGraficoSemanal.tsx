'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { CoberturaDoPedido, OrigemEmbalagem, PontoDia, PontoSemana, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { EvolucaoDetalheSemana } from './EvolucaoDetalheSemana';
import { EvolucaoGraficoAlcance } from './EvolucaoGraficoAlcance';
import { EvolucaoGraficoDica, posicaoDica, type PosicaoDica } from './EvolucaoGraficoDica';
import { formatarInteiro, siglaLeitura } from './evolucao-format';
import { valoresDaSemana, type ValoresSemana } from './evolucao-grafico-leitura';
import { nomeEixo, rotuloGrafico, rotuloSemana } from './evolucao-grafico-rotulo';
import { recortarSemanas } from './evolucao-grafico-semanas';
import type { LeituraVolume } from './evolucao-url';
import { useTelaEstreita } from './use-tela-estreita';

const CORES = { boleado: '#d97706', assado: '#3F0313', embalado: '#047857' } as const;
const TRACO = { boleado: undefined, assado: '8 5', embalado: '2 4' } as const;
type Etapa = keyof typeof CORES;

type Quadro = {
  largura: number;
  altura: number;
  esquerda: number;
  direita: number;
  topo: number;
  base: number;
  fonte: string;
  curto: boolean;
};

const AMPLO: Quadro = {
  largura: 720,
  altura: 292,
  esquerda: 64,
  direita: 56,
  topo: 18,
  base: 78,
  fonte: 'text-[10px]',
  curto: false,
};
const CURTO: Quadro = {
  largura: 300,
  altura: 196,
  esquerda: 58,
  direita: 28,
  topo: 12,
  base: 36,
  fonte: 'text-[12px]',
  curto: true,
};

type Props = {
  semanas: PontoSemana[];
  selecionada: string | null;
  dias: PontoDia[];
  diasPorSemana: Record<string, PontoDia[]>;
  gaps: Record<string, CoberturaDoPedido>;
  origens: Record<string, OrigemEmbalagem>;
  unidade: UnidadePainel;
  leitura: LeituraVolume;
  onSelect: (inicio: string) => void;
};

export function EvolucaoGraficoSemanal({
  semanas,
  selecionada,
  dias,
  diasPorSemana,
  gaps,
  origens,
  unidade,
  leitura,
  onSelect,
}: Props) {
  const estreita = useTelaEstreita();
  const [completo, setCompleto] = useState(false);
  const [dica, setDica] = useState<{ inicio: string; posicao: PosicaoDica } | null>(null);
  const moldura = useRef<HTMLDivElement>(null);
  const detalhe = useRef<HTMLDivElement>(null);
  const pedido = useRef<string | null>(null);
  const quadro = estreita && !completo ? CURTO : AMPLO;
  const visiveis = recortarSemanas(semanas, selecionada, quadro.curto ? 6 : null);
  const lidas = new Map(visiveis.map((semana) => [semana.inicio, lerSemana(semana, diasPorSemana, unidade, leitura)]));
  const ativa = visiveis.find((semana) => semana.inicio === selecionada) ?? null;
  const semanaDica = visiveis.find((semana) => semana.inicio === dica?.inicio) ?? null;
  const maximo = Math.max(1, ...[...lidas.values()].flatMap((valores) => [valores.boleado, valores.assado, valores.embalado]));
  const sigla = siglaLeitura(unidade, leitura);

  const aberta = semanas.find((semana) => semana.inicio === selecionada) ?? null;

  function apontar(semana: PontoSemana, event: MouseEvent) {
    const host = moldura.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    setDica({
      inicio: semana.inicio,
      posicao: posicaoDica(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height),
    });
  }

  function escolher(inicio: string) {
    pedido.current = inicio;
    onSelect(inicio);
  }

  useEffect(() => {
    if (pedido.current !== selecionada) return;
    pedido.current = null;
    const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    detalhe.current?.scrollIntoView({ block: 'nearest', behavior: reduzir ? 'auto' : 'smooth' });
  }, [selecionada]);

  return (
    <section ref={moldura} className="relative rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-stone-900">{estreita ? 'Semanas' : '12 semanas'}</h2>
          {estreita && semanas.length > 6 ? (
            <EvolucaoGraficoAlcance completo={completo} onChange={setCompleto} />
          ) : null}
        </div>
        <Legenda />
      </header>
      <div className={quadro.curto ? 'overflow-hidden' : 'overflow-x-auto'}>
        <div className={quadro.curto ? 'overflow-hidden' : 'min-w-[680px] overflow-hidden'}>
        <svg
          viewBox={`0 0 ${quadro.largura} ${quadro.altura}`}
          className="h-auto w-full overflow-hidden"
          role="img"
          aria-label={rotuloGrafico(ativa, lidas.get(ativa?.inicio ?? '') ?? null, unidade, leitura, sigla)}
        >
          <Eixo maximo={maximo} quadro={quadro} unidade={unidade} leitura={leitura} />
          {visiveis.map((semana, indice) => (
            <Coluna
              key={semana.inicio}
              semana={semana}
              indice={indice}
              total={visiveis.length}
              ativa={semana.inicio === selecionada}
              quadro={quadro}
              onSelect={escolher}
              dicaNoToque={estreita}
              valores={lidas.get(semana.inicio)}
              sigla={sigla}
              onApontar={apontar}
              onSair={() => {
                if (!estreita) setDica(null);
              }}
            />
          ))}
          <Serie semanas={visiveis} etapa="boleado" maximo={maximo} quadro={quadro} lidas={lidas} />
          <Serie semanas={visiveis} etapa="assado" maximo={maximo} quadro={quadro} lidas={lidas} />
          <Serie semanas={visiveis} etapa="embalado" maximo={maximo} quadro={quadro} lidas={lidas} />
        </svg>
        </div>
      </div>
      {semanaDica && dica ? (
        <EvolucaoGraficoDica
          semana={semanaDica}
          valores={lidas.get(semanaDica.inicio) ?? valoresZerados()}
          sigla={sigla}
          posicao={dica.posicao}
        />
      ) : null}
      {aberta && dias.length > 0 ? (
        <div ref={detalhe} className="mt-4 border-t border-stone-100 pt-4">
          <EvolucaoDetalheSemana
            rotulo={aberta.rotulo}
            parcial={aberta.parcial}
            dias={dias}
            gaps={gaps}
            origens={origens}
            unidade={unidade}
          />
        </div>
      ) : null}
    </section>
  );
}

function Legenda() {
  return (
    <div className="flex flex-wrap gap-3 text-xs text-stone-700">
      <Item etapa="boleado" nome="Boleados" />
      <Item etapa="assado" nome="Assados" />
      <Item etapa="embalado" nome="Embalados" />
    </div>
  );
}

function Item({ etapa, nome }: { etapa: Etapa; nome: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="36" height="12" aria-hidden="true">
        <line x1="1" y1="6" x2="24" y2="6" stroke={CORES[etapa]} strokeWidth="2.5" strokeDasharray={TRACO[etapa]} />
        <Marcador etapa={etapa} x={30} y={6} />
      </svg>
      {nome}
    </span>
  );
}

function Eixo({
  maximo,
  quadro,
  unidade,
  leitura,
}: {
  maximo: number;
  quadro: Quadro;
  unidade: UnidadePainel;
  leitura: LeituraVolume;
}) {
  return (
    <g className={`fill-stone-500 ${quadro.fonte}`}>
      {quadro.curto ? null : (
        <text transform={`rotate(-90 12 ${quadro.altura / 2})`} x={12} y={quadro.altura / 2} textAnchor="middle">
          {nomeEixo(unidade, leitura)}
        </text>
      )}
      {[0, 0.5, 1].map((fracao) => {
        const y = quadro.topo + fracao * (quadro.altura - quadro.topo - quadro.base);
        return (
          <g key={fracao}>
            <line x1={quadro.esquerda} x2={quadro.largura - quadro.direita} y1={y} y2={y} stroke="#e7e5e4" />
            <text x={quadro.esquerda - 6} y={y + 3} textAnchor="end">
              {rotuloEixoY(Math.round(maximo * (1 - fracao)), quadro.curto)}
            </text>
          </g>
        );
      })}
    </g>
  );
}

function Faixa({ centro, total, quadro }: { centro: number; total: number; quadro: Quadro }) {
  const vao = total <= 1 ? 36 : (quadro.largura - quadro.esquerda - quadro.direita) / (total - 1);
  const largura = Math.min(vao * 0.7, 64);
  const x = Math.max(4, Math.min(centro - largura / 2, quadro.largura - largura - 4));
  const altura = quadro.altura - quadro.topo - quadro.base;
  return <rect x={x} y={quadro.topo} width={largura} height={altura} rx={8} fill="#fef3c7" />;
}

function Coluna({
  semana,
  indice,
  total,
  ativa,
  quadro,
  valores,
  sigla,
  onSelect,
  dicaNoToque,
  onApontar,
  onSair,
}: {
  semana: PontoSemana;
  indice: number;
  total: number;
  ativa: boolean;
  quadro: Quadro;
  valores: ValoresSemana | undefined;
  sigla: string;
  onSelect: (inicio: string) => void;
  dicaNoToque: boolean;
  onApontar: (semana: PontoSemana, event: MouseEvent) => void;
  onSair: () => void;
}) {
  const centro = xDe(indice, total, quadro);
  const largura = (quadro.largura - quadro.esquerda - quadro.direita) / total;
  const yRotulo = quadro.altura - quadro.base + 16;
  return (
    <g>
      {ativa ? <Faixa centro={centro} total={total} quadro={quadro} /> : null}
      <text
        x={centro}
        y={yRotulo}
        textAnchor={quadro.curto ? 'middle' : 'start'}
        transform={quadro.curto ? undefined : `rotate(42 ${centro} ${yRotulo})`}
        className={ativa || semana.parcial ? `fill-amber-800 font-semibold ${quadro.fonte}` : `fill-stone-500 ${quadro.fonte}`}
      >
        {rotuloEixo(semana, quadro.curto)}
      </text>
      <rect
        x={centro - largura / 2}
        y={quadro.topo}
        width={Math.max(largura, quadro.curto ? 44 : largura)}
        height={quadro.altura - quadro.topo - 4}
        fill="transparent"
        stroke="transparent"
        strokeWidth="3"
        className="cursor-pointer outline-none focus-visible:stroke-amber-600"
        role="button"
        tabIndex={0}
        aria-pressed={ativa}
        aria-label={rotuloSemana(semana, valores, sigla)}
        onClick={(event) => {
          onSelect(semana.inicio);
          if (dicaNoToque) onApontar(semana, event);
        }}
        onMouseEnter={(event) => onApontar(semana, event)}
        onMouseMove={(event) => onApontar(semana, event)}
        onMouseLeave={onSair}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          onSelect(semana.inicio);
        }}
      />
    </g>
  );
}

function Serie({
  semanas,
  etapa,
  maximo,
  quadro,
  lidas,
}: {
  semanas: PontoSemana[];
  etapa: Etapa;
  maximo: number;
  quadro: Quadro;
  lidas: Map<string, ValoresSemana>;
}) {
  const pontos = semanas.map((semana, indice) => ({
    x: xDe(indice, semanas.length, quadro),
    y: yDe(lidas.get(semana.inicio)?.[etapa] ?? 0, maximo, quadro),
  }));
  const ultimo = semanas.at(-1);
  const solidos = ultimo?.parcial ? pontos.slice(0, -1) : pontos;
  const trecho = ultimo?.parcial && pontos.length > 1 ? pontos.slice(-2) : [];
  const fim = pontos.at(-1);
  return (
    <g fill="none" stroke={CORES[etapa]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" pointerEvents="none">
      {solidos.length > 1 ? <polyline points={juntar(solidos)} strokeDasharray={TRACO[etapa]} /> : null}
      {trecho.length === 2 ? <polyline points={juntar(trecho)} strokeDasharray={TRACO[etapa]} opacity="0.45" /> : null}
      {fim ? <Marcador etapa={etapa} x={fim.x} y={fim.y} /> : null}
    </g>
  );
}

function Marcador({ etapa, x, y }: { etapa: Etapa; x: number; y: number }) {
  if (etapa === 'boleado') return <circle cx={x} cy={y} r="3.5" fill={CORES.boleado} stroke="none" />;
  if (etapa === 'assado') return <rect x={x - 3} y={y - 3} width="6" height="6" fill={CORES.assado} stroke="none" />;
  return <polygon points={`${x},${y - 4.5} ${x + 4},${y} ${x},${y + 4.5} ${x - 4},${y}`} fill={CORES.embalado} stroke="none" />;
}

function lerSemana(
  semana: PontoSemana,
  diasPorSemana: Record<string, PontoDia[]>,
  unidade: UnidadePainel,
  leitura: LeituraVolume,
): ValoresSemana {
  return valoresDaSemana(semana, diasPorSemana[semana.inicio], unidade, leitura);
}

function valoresZerados(): ValoresSemana {
  return { boleado: 0, assado: 0, embalado: 0 };
}

function juntar(pontos: { x: number; y: number }[]): string {
  return pontos.map((ponto) => `${ponto.x},${ponto.y}`).join(' ');
}

function rotuloEixoY(valor: number, curto: boolean): string {
  if (!curto || valor < 10000) return formatarInteiro(valor);
  return `${formatarInteiro(Math.round(valor / 1000))} mil`;
}

function rotuloEixo(semana: PontoSemana, curto: boolean): string {
  if (!curto) return semana.rotulo;
  const [, mes, dia] = semana.inicio.split('-');
  return `${dia}/${mes}`;
}

function xDe(indice: number, total: number, quadro: Quadro): number {
  if (total <= 1) return quadro.esquerda;
  const largura = quadro.largura - quadro.esquerda - quadro.direita;
  return quadro.esquerda + (indice / (total - 1)) * largura;
}

function yDe(valor: number, maximo: number, quadro: Quadro): number {
  const altura = quadro.altura - quadro.topo - quadro.base;
  return quadro.topo + (1 - valor / maximo) * altura;
}
