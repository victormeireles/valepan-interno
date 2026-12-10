'use client';

import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AbaMofo } from './use-aba-mofo';

const ABAS: { id: AbaMofo; rotulo: string }[] = [
  { id: 'observacao', rotulo: 'Em observação' },
  { id: 'nao-conforme', rotulo: 'Não conforme' },
  { id: 'encerrados', rotulo: 'Encerrados' },
];

export function ControleMofoAbas({ aba, onChange }: { aba: AbaMofo; onChange: (aba: AbaMofo) => void }) {
  return (
    <div role="tablist" aria-label="Controle de lotes" className="inline-flex flex-wrap gap-1 rounded-xl bg-stone-100 p-1">
      {ABAS.map((item) => (
        <button
          key={item.id}
          id={`aba-mofo-${item.id}`}
          type="button"
          role="tab"
          aria-selected={aba === item.id}
          aria-controls={`painel-mofo-${item.id}`}
          className={classeAba(aba === item.id)}
          onClick={() => onChange(item.id)}
        >
          {item.rotulo}
        </button>
      ))}
    </div>
  );
}

function classeAba(ativa: boolean): string {
  const base = `${ANEL_FOCO} inline-flex min-h-11 items-center rounded-[9px] px-4 text-sm font-medium`;
  if (!ativa) return `${base} text-stone-600 hover:text-stone-800`;
  return `${base} border border-stone-200 bg-white text-stone-900 shadow-control`;
}
