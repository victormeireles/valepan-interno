'use client';

import { useState } from 'react';
import { corrigirClimaMofo, limparClimaMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { controleMofoNumero } from '@/features/controle-mofo/controle-mofo-numero';
import type { AvisoMofo, ClimaDiaTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { useResultadoMofo } from './use-resultado-mofo';

type Props = {
  data: string;
  dia: ClimaDiaTela | undefined;
  podeEditar: boolean;
  onAviso: AvisoMofo;
};

export function ControleMofoClimaDiaEditor({ data, dia, podeEditar, onAviso }: Props) {
  if (!podeEditar) return <DiaSomenteLeitura data={data} dia={dia} />;
  return <DiaFormulario data={data} dia={dia} onAviso={onAviso} />;
}

function DiaSomenteLeitura({ data, dia }: { data: string; dia: ClimaDiaTela | undefined }) {
  return (
    <article className="rounded-xl border border-stone-200 bg-white p-4 shadow-control">
      <h3 className="font-mono text-sm font-semibold tabular-nums text-stone-900">{formatISODateBr(data)}</h3>
      <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
        <Leitura rotulo="Mínima" valor={dia?.tempMin} unidade="°C" />
        <Leitura rotulo="Máxima" valor={dia?.tempMax} unidade="°C" />
        <Leitura rotulo="mm" valor={dia?.chuvaMm} unidade="mm" />
      </dl>
    </article>
  );
}

function Leitura({ rotulo, valor, unidade }: { rotulo: string; valor: number | null | undefined; unidade: string }) {
  const texto = valor == null ? '—' : `${controleMofoNumero.exibir(valor)} ${unidade}`;
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.08em] text-stone-500">{rotulo}</dt>
      <dd className="mt-1 font-mono tabular-nums text-stone-800">{texto}</dd>
    </div>
  );
}

function DiaFormulario({
  data,
  dia,
  onAviso,
}: {
  data: string;
  dia: ClimaDiaTela | undefined;
  onAviso: AvisoMofo;
}) {
  const publicar = useResultadoMofo(onAviso);
  const [minima, setMinima] = useState(textoInicial(dia?.tempMin));
  const [maxima, setMaxima] = useState(textoInicial(dia?.tempMax));
  const [milimetros, setMilimetros] = useState(textoInicial(dia?.chuvaMm));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    const trio = controleMofoNumero.lerTrio(minima, maxima, milimetros);
    if (trio.tipo === 'erro') {
      setErro(trio.mensagem);
      return;
    }
    setSalvando(true);
    setErro(null);
    const resultado = trio.tipo === 'limpar'
      ? await limparClimaMofo(data)
      : await corrigirClimaMofo({ data, tempMin: trio.tempMin, tempMax: trio.tempMax, chuvaMm: trio.chuvaMm });
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    if (trio.tipo === 'limpar') {
      setMinima('');
      setMaxima('');
      setMilimetros('');
    }
    publicar(true, trio.tipo === 'limpar' ? 'Clima limpo.' : 'Clima salvo.');
  };

  const limparDia = async () => {
    setSalvando(true);
    setErro(null);
    const resultado = await limparClimaMofo(data);
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    setMinima('');
    setMaxima('');
    setMilimetros('');
    publicar(true, 'Clima limpo.');
  };

  return (
    <form
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-control"
      onSubmit={(event) => {
        event.preventDefault();
        if (!salvando) void salvar();
      }}
    >
      <h3 className="font-mono text-sm font-semibold tabular-nums text-stone-900">{formatISODateBr(data)}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Input label="Mínima" numeric inputMode="decimal" value={minima} onChange={(event) => setMinima(event.target.value)} />
        <Input label="Máxima" numeric inputMode="decimal" value={maxima} onChange={(event) => setMaxima(event.target.value)} />
        <Input label="mm" numeric inputMode="decimal" value={milimetros} onChange={(event) => setMilimetros(event.target.value)} />
      </div>
      {erro ? <p role="alert" className="mt-3 text-sm text-danger-fg">{erro}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="submit" size="lg" className={ANEL_FOCO} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</Button>
        <Button type="button" size="lg" variant="secondary" className={ANEL_FOCO} disabled={salvando} onClick={() => void limparDia()}>
          Limpar
        </Button>
      </div>
    </form>
  );
}

function textoInicial(valor: number | null | undefined): string {
  return valor == null ? '' : controleMofoNumero.exibir(valor);
}
