import type { EtapaEvolucao, PontoSemana } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatarInteiro } from './evolucao-format';
import type { ValoresSemana } from './evolucao-grafico-leitura';

const CORES: Record<EtapaEvolucao, string> = {
  boleado: '#d97706',
  assado: '#3F0313',
  embalado: '#047857',
};

const LINHAS: { etapa: EtapaEvolucao; nome: string }[] = [
  { etapa: 'boleado', nome: 'Boleados' },
  { etapa: 'assado', nome: 'Assados' },
  { etapa: 'embalado', nome: 'Embalados' },
];

export type PosicaoDica = { esquerda: number; topo: number };

export function posicaoDica(cursorX: number, cursorY: number, largura: number, altura: number): PosicaoDica {
  const caixa = 232;
  const folga = 12;
  const esquerda = cursorX + caixa + folga > largura ? cursorX - caixa - folga : cursorX + folga;
  const topo = Math.min(Math.max(8, cursorY - 24), Math.max(8, altura - 168));
  return { esquerda: Math.max(8, esquerda), topo };
}

export function EvolucaoGraficoDica({
  semana,
  valores,
  sigla,
  posicao,
}: {
  semana: PontoSemana;
  valores: ValoresSemana;
  sigla: string;
  posicao: PosicaoDica;
}) {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-56 rounded-xl border border-stone-200 bg-white p-3 shadow-md"
      style={{ left: posicao.esquerda, top: posicao.topo }}
    >
      <p className="text-sm font-medium text-stone-900">
        {semana.rotulo}
        {semana.parcial ? <span className="ml-2 text-amber-800">Parcial</span> : null}
      </p>
      <ul className="mt-2 space-y-2">
        {LINHAS.map((linha) => (
          <li key={linha.etapa}>
            <Linha etapa={linha.etapa} nome={linha.nome} valor={valores[linha.etapa]} sigla={sigla} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Linha({ etapa, nome, valor, sigla }: { etapa: EtapaEvolucao; nome: string; valor: number; sigla: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CORES[etapa] }} />
      <span className="text-xs text-stone-500">{nome}</span>
      <span className="ml-auto font-mono text-sm font-semibold tabular-nums text-stone-900">
        {formatarInteiro(valor)} {sigla}
      </span>
    </div>
  );
}
