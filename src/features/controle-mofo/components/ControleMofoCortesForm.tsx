'use client';

import { useState } from 'react';
import { alterarCortesMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { CortesClima } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import { controleMofoNumero } from '@/features/controle-mofo/controle-mofo-numero';
import type { AvisoMofo } from '@/features/controle-mofo/controle-mofo-tipos';
import { useResultadoMofo } from './use-resultado-mofo';

type Props = {
  cortes: CortesClima;
  onAviso: AvisoMofo;
};

export function ControleMofoCortesForm({ cortes, onAviso }: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [moderada, setModerada] = useState(controleMofoNumero.exibir(cortes.moderadaMm));
  const [forte, setForte] = useState(controleMofoNumero.exibir(cortes.forteMm));
  const [calor, setCalor] = useState(controleMofoNumero.exibir(cortes.calorC));
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    const lido = controleMofoNumero.lerCortes(moderada, forte, calor);
    if (!lido.ok) {
      setErro(lido.mensagem);
      return;
    }
    setSalvando(true);
    setErro(null);
    const resultado = await alterarCortesMofo(lido.cortes);
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    publicar(true, 'Cortes atualizados.');
  };

  return (
    <form
      className="rounded-xl border border-stone-200 bg-white p-4 shadow-control"
      onSubmit={(event) => {
        event.preventDefault();
        if (!salvando) void salvar();
      }}
    >
      <h2 className="font-semibold text-stone-900">Cortes do clima</h2>
      <p className="mt-1 text-sm text-stone-600">Salvar recalcula o rótulo dos dias já preenchidos.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Input label="Moderada a partir de (mm)" numeric inputMode="decimal" value={moderada} onChange={(event) => setModerada(event.target.value)} />
        <Input label="Forte a partir de (mm)" numeric inputMode="decimal" value={forte} onChange={(event) => setForte(event.target.value)} />
        <Input label="Calor forte a partir de (°C)" numeric inputMode="decimal" value={calor} onChange={(event) => setCalor(event.target.value)} />
      </div>
      {erro ? <p role="alert" className="mt-3 text-sm text-danger-fg">{erro}</p> : null}
      <div className="mt-3">
        <Button type="submit" size="lg" className={ANEL_FOCO} disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar cortes'}</Button>
      </div>
    </form>
  );
}
