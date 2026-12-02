'use client';

type PerdaRemoverDialogoProps = {
  removendo: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
};

export default function PerdaRemoverDialogo({
  removendo,
  onConfirmar,
  onCancelar,
}: PerdaRemoverDialogoProps) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-stone-900/40 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="perda-remover-titulo"
        aria-describedby="perda-remover-texto"
        className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-5 shadow-lg"
      >
        <h2 id="perda-remover-titulo" className="text-lg font-bold tracking-tight text-stone-900">
          Remover perda
        </h2>
        <p id="perda-remover-texto" className="mt-2 text-sm text-stone-600">
          A perda e a foto serão apagadas.
        </p>
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancelar}
            disabled={removendo}
            className="min-h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={removendo}
            className="min-h-11 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            Remover
          </button>
        </div>
      </div>
    </div>
  );
}
