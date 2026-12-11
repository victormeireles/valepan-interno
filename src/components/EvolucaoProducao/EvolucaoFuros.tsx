'use client';

import type { FuroRendimento } from '@/domain/evolucao-producao/furo-rendimento';
import type { UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatISODateBrNoYear } from '@/lib/utils/date-utils';
import { formatarInteiro } from './evolucao-format';
import { fraseFuro, ordenarFuros } from './evolucao-furo-frase';

export function EvolucaoFuros({
  furos,
  erro,
  unidade,
  onRepetir,
}: {
  furos: FuroRendimento[] | null;
  erro: string | null;
  unidade: UnidadePainel;
  onRepetir: () => void;
}) {
  if (erro) return <Erro mensagem={erro} onRepetir={onRepetir} />;
  if (!furos) return <p role="status" className="text-sm text-stone-600">Lendo as ordens que não fecham</p>;
  const lista = ordenarFuros(furos, unidade);
  if (lista.length === 0) {
    return (
      <p className="rounded-xl border border-stone-200 bg-white px-4 py-6 text-sm text-stone-600 shadow-sm">
        Nenhuma ordem com furo neste recorte.
      </p>
    );
  }
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-medium text-stone-700">{rotuloContagem(lista.length)}</h2>
      <ul className="space-y-2">
        {lista.map((furo) => (
          <li key={furo.chave} className="rounded-xl border border-stone-200 bg-white px-4 py-3 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              {formatISODateBrNoYear(furo.data)} · {furo.ordem}
            </p>
            <p className="mt-0.5 text-sm font-medium text-stone-900">{furo.familia}</p>
            <p className="mt-1 text-sm text-stone-700">{fraseFuro(furo, unidade)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function rotuloContagem(total: number): string {
  if (total === 1) return '1 ordem que não fecha';
  return `${formatarInteiro(total)} ordens que não fecham`;
}

function Erro({ mensagem, onRepetir }: { mensagem: string; onRepetir: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <p>{mensagem}</p>
      <button
        type="button"
        className="mt-2 min-h-11 cursor-pointer font-medium underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
        onClick={onRepetir}
      >
        Tentar de novo
      </button>
    </div>
  );
}
