'use client';

import type {
  PainelSemana,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import {
  COR_OUTROS,
  COR_PRINCIPAL,
  contarReclamacoes,
  diaMes,
  formatarCaixas,
} from '@/features/reclamacoes/reclamacao-painel-format';

const CAIXAS_VISIVEIS = 0.001;

type Props = {
  semana: PainelSemana;
  topo: number;
  comRotulo: boolean;
  ativa: boolean;
  onApontar: (inicio: string | null) => void;
  onRecorte: (recorte: ReclamacaoPeriodo | null) => void;
};

export default function ReclamacaoGraficoColuna({
  semana,
  topo,
  comRotulo,
  ativa,
  onApontar,
  onRecorte,
}: Props) {
  const { inicio, fim, caixas, caixasPrincipal, reclamacoes } = semana;
  const outros = caixas - caixasPrincipal;
  const temOutros = outros > CAIXAS_VISIVEIS;
  const altura = (valor: number) => `${(valor / topo) * 100}%`;
  const fundo = ativa ? 'bg-amber-100' : semana.aberta ? 'bg-stone-200/60' : '';

  return (
    <button
      type="button"
      aria-pressed={ativa}
      aria-label={`Semana de ${diaMes(inicio)}: ${formatarCaixas(caixas)} caixas, ${contarReclamacoes(reclamacoes)}`}
      onMouseEnter={() => onApontar(inicio)}
      onMouseLeave={() => onApontar(null)}
      onFocus={() => onApontar(inicio)}
      onBlur={() => onApontar(null)}
      onClick={() => onRecorte(ativa ? null : { inicio, fim })}
      className="group relative flex min-w-0 flex-1 flex-col focus:outline-none"
    >
      <span
        className={`flex min-h-0 w-full flex-1 flex-col items-center justify-end gap-0.5 group-hover:bg-amber-50 group-focus-visible:ring-2 group-focus-visible:ring-inset group-focus-visible:ring-amber-500 ${fundo}`}
      >
        {temOutros ? (
          <span
            className="min-h-0.5 w-3/5 max-w-6 rounded-t"
            style={{ height: altura(outros), background: COR_OUTROS }}
          />
        ) : null}
        {caixasPrincipal > 0 ? (
          <span
            className={`min-h-0.5 w-3/5 max-w-6 ${temOutros ? '' : 'rounded-t'}`}
            style={{ height: altura(caixasPrincipal), background: COR_PRINCIPAL }}
          />
        ) : null}
      </span>
      <span className="relative h-6 w-full shrink-0">
        {comRotulo ? (
          <span className="absolute left-1/2 top-1.5 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] tabular-nums text-text-muted">
            {diaMes(inicio)}
          </span>
        ) : null}
      </span>
    </button>
  );
}
