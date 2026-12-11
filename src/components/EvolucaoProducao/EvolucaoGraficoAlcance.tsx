type Props = {
  completo: boolean;
  onChange: (valor: boolean) => void;
};

export function EvolucaoGraficoAlcance({ completo, onChange }: Props) {
  return (
    <div className="flex rounded-lg border border-stone-200 p-0.5" role="group" aria-label="Alcance do gráfico">
      <Opcao ativo={!completo} onClick={() => onChange(false)}>
        6 sem
      </Opcao>
      <Opcao ativo={completo} onClick={() => onChange(true)}>
        12 sem
      </Opcao>
    </div>
  );
}

function Opcao({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      className={`min-h-11 cursor-pointer touch-manipulation rounded-md px-3 text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 motion-reduce:transition-none ${
        ativo ? 'bg-amber-600 text-white' : 'text-stone-600'
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
