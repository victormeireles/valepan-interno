'use client';

import {
  LOCAIS_MOFO,
  ROTULO_LOCAL_MOFO,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';

const CAMPO =
  'min-h-24 w-full rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-base text-stone-900 shadow-control focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/35';

const LOCAIS = LOCAIS_MOFO.map((valor) => ({ valor, rotulo: ROTULO_LOCAL_MOFO[valor] }));

export function ControleMofoOndeMofou({
  nome,
  locais,
  onChange,
}: {
  nome: string;
  locais: readonly string[];
  onChange: (locais: string[]) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-sm font-medium text-stone-700">Onde mofou</legend>
      <p className="text-sm text-stone-500">Pode marcar mais de um.</p>
      <div className="flex flex-wrap gap-2">
        {LOCAIS.map((opcao) => (
          <Lugar
            key={opcao.valor}
            nome={nome}
            opcao={opcao}
            ativo={locais.includes(opcao.valor)}
            onChange={() => onChange(alternar(locais, opcao.valor))}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function ControleMofoDetalheCampo({
  id,
  valor,
  onChange,
}: {
  id: string;
  valor: string;
  onChange: (valor: string) => void;
}) {
  return (
    <Campo
      id={id}
      legenda="Detalhe"
      placeholder="Mancha, cheiro, miolo úmido"
      valor={valor}
      onChange={onChange}
    />
  );
}

export function ControleMofoDiaCampo({
  id,
  valor,
  onChange,
}: {
  id: string;
  valor: string;
  onChange: (valor: string) => void;
}) {
  return (
    <Campo
      id={id}
      legenda="No dia"
      dica="Vale para todos os pacotes deste dia."
      placeholder="Obra, calor, interferência"
      valor={valor}
      onChange={onChange}
    />
  );
}

function Campo({
  id,
  legenda,
  dica,
  placeholder,
  valor,
  onChange,
}: {
  id: string;
  legenda: string;
  dica?: string;
  placeholder: string;
  valor: string;
  onChange: (valor: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={id}>
      {legenda}
      {dica ? <span className="font-normal text-stone-500">{dica}</span> : null}
      <textarea
        id={id}
        value={valor}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={`${CAMPO} ${ANEL_FOCO}`}
      />
    </label>
  );
}

function Lugar({
  nome,
  opcao,
  ativo,
  onChange,
}: {
  nome: string;
  opcao: { valor: string; rotulo: string };
  ativo: boolean;
  onChange: () => void;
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
        type="checkbox"
        name={nome}
        value={opcao.valor}
        checked={ativo}
        onChange={onChange}
      />
      {opcao.rotulo}
    </label>
  );
}

function alternar(atuais: readonly string[], valor: string): string[] {
  return atuais.includes(valor) ? atuais.filter((item) => item !== valor) : [...atuais, valor];
}
