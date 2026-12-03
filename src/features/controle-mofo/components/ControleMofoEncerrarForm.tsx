'use client';

import { useState } from 'react';
import { encerrarPacoteMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO, ROTULO_MOTIVO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, MotivoEncerramentoTela, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { useResultadoMofo } from './use-resultado-mofo';

const OBSERVACAO =
  'min-h-24 w-full rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-base text-stone-900 shadow-control focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/35';

const MOTIVOS = Object.entries(ROTULO_MOTIVO) as [MotivoEncerramentoTela, string][];

type Props = {
  pacote: PacoteTela;
  onAviso: AvisoMofo;
  onFechar: () => void;
};

export function ControleMofoEncerrarForm({ pacote, onAviso, onFechar }: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [motivo, setMotivo] = useState<MotivoEncerramentoTela | ''>('');
  const [observacao, setObservacao] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    if (!motivo) {
      setErro('Escolha o motivo.');
      return;
    }
    setSalvando(true);
    setErro(null);
    const resultado = await encerrarPacoteMofo(pacote.id, motivo, observacao.trim() || null);
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    publicar(true, 'Pacote encerrado.');
    onFechar();
  };

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!salvando) void salvar();
      }}
    >
      <p className="text-sm text-stone-700">
        {pacote.produtoNome}{' · '}
        <span className="font-mono tabular-nums">{formatISODateBr(pacote.dataProducao)}</span>
      </p>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-stone-700">
          Motivo <span className="text-danger">*</span>
        </legend>
        {MOTIVOS.map(([valor, rotulo]) => (
          <label
            key={valor}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-stone-200 bg-white px-3 text-sm text-stone-800"
          >
            <input
              type="radio"
              name={`motivo-${pacote.id}`}
              value={valor}
              checked={motivo === valor}
              onChange={() => setMotivo(valor)}
              className={`${ANEL_FOCO} h-4 w-4 accent-amber-600`}
            />
            {rotulo}
          </label>
        ))}
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={`obs-encerrar-${pacote.id}`}>
        Observação
        <textarea
          id={`obs-encerrar-${pacote.id}`}
          value={observacao}
          onChange={(event) => setObservacao(event.target.value)}
          className={`${OBSERVACAO} ${ANEL_FOCO}`}
        />
      </label>
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      <Button type="submit" size="lg" className={ANEL_FOCO} disabled={!motivo || salvando}>
        {salvando ? 'Salvando…' : 'Encerrar'}
      </Button>
    </form>
  );
}
