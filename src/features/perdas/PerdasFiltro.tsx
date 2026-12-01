'use client';

import PerdaCampo from './PerdaCampo';
import { TEXTO_PERIODO_INVALIDO } from './perdas-etapas';

type PerdasFiltroProps = {
  inicio: string;
  fim: string;
  periodoInvalido: boolean;
  onAlterar: (inicio: string, fim: string) => void;
};

const CLASSE_CAMPO_DATA =
  'min-h-11 rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:ring-offset-2';

export default function PerdasFiltro({ inicio, fim, periodoInvalido, onAlterar }: PerdasFiltroProps) {
  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-end gap-3">
        <PerdaCampo rotulo="Início">
          <input
            type="date"
            value={inicio}
            onChange={(evento) => onAlterar(evento.target.value, fim)}
            className={CLASSE_CAMPO_DATA}
          />
        </PerdaCampo>
        <PerdaCampo rotulo="Fim">
          <input
            type="date"
            value={fim}
            onChange={(evento) => onAlterar(inicio, evento.target.value)}
            className={CLASSE_CAMPO_DATA}
          />
        </PerdaCampo>
      </div>
      {periodoInvalido && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {TEXTO_PERIODO_INVALIDO}
        </p>
      )}
    </div>
  );
}
