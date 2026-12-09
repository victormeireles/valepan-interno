'use client';

type Opcao = { valor: string; rotulo: string };

type Props = {
  legenda: string;
  nome: string;
  valor: string;
  opcoes: Opcao[];
  onChange: (valor: string) => void;
};

export function ControleMofoEscolha({ legenda, nome, valor, opcoes, onChange }: Props) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium text-stone-700">{legenda}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((opcao) => (
          <OpcaoEscolha
            key={opcao.valor}
            nome={nome}
            opcao={opcao}
            ativo={valor === opcao.valor}
            onChange={onChange}
          />
        ))}
      </div>
    </fieldset>
  );
}

function OpcaoEscolha({
  nome,
  opcao,
  ativo,
  onChange,
}: {
  nome: string;
  opcao: Opcao;
  ativo: boolean;
  onChange: (valor: string) => void;
}) {
  const estilo = ativo
    ? 'border-amber-600 bg-amber-600 text-white'
    : 'border-stone-300 bg-white text-stone-800 hover:bg-stone-50';
  return (
    <label
      className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-sm font-medium focus-within:ring-2 focus-within:ring-amber-500 focus-within:ring-offset-2 ${estilo}`}
    >
      <input
        className="sr-only"
        type="radio"
        name={nome}
        value={opcao.valor}
        checked={ativo}
        onChange={() => onChange(opcao.valor)}
      />
      {opcao.rotulo}
    </label>
  );
}
