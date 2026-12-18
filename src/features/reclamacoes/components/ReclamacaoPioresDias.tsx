'use client';

import { formatarDataIsoPtBr } from '@/domain/reclamacoes/reclamacao-data';
import type {
  PainelDia,
  ReclamacaoBaseData,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import {
  contarReclamacoes,
  formatarCaixas,
} from '@/features/reclamacoes/reclamacao-painel-format';

type Props = {
  dias: PainelDia[];
  base: ReclamacaoBaseData;
  recorte: ReclamacaoPeriodo | null;
  onRecorte: (recorte: ReclamacaoPeriodo | null) => void;
};

function contarClientes(total: number): string {
  return total === 1 ? '1 cliente' : `${total} clientes`;
}

export default function ReclamacaoPioresDias({ dias, base, recorte, onRecorte }: Props) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-text-strong">
        Piores dias de {base === 'fabricacao' ? 'fabricação' : 'problema'}
      </h2>
      {dias.length === 0 ? (
        <p className="mt-3 text-sm text-text-muted">Nenhuma reclamação no período.</p>
      ) : null}
      <ul className="mt-2 divide-y divide-stone-100">
        {dias.map((dia) => {
          const ativo = recorte?.inicio === dia.data && recorte.fim === dia.data;
          return (
            <li key={dia.data}>
              <button
                type="button"
                aria-pressed={ativo}
                onClick={() =>
                  onRecorte(ativo ? null : { inicio: dia.data, fim: dia.data })
                }
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-2 py-1.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  ativo ? 'bg-amber-100' : 'hover:bg-amber-50'
                }`}
              >
                <span>
                  <span className="block font-mono text-sm tabular-nums text-text-strong">
                    {formatarDataIsoPtBr(dia.data)}
                  </span>
                  <span className="block text-xs text-text-muted">
                    {contarReclamacoes(dia.reclamacoes)} · {contarClientes(dia.clientes)}
                  </span>
                </span>
                <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-text-strong">
                  {formatarCaixas(dia.caixas)} CX
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
