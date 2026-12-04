'use client';

import { useState } from 'react';
import { excluirPacoteMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { useResultadoMofo } from './use-resultado-mofo';

type Props = {
  pacote: PacoteTela;
  onAviso: AvisoMofo;
  onFechar: () => void;
};

export function ControleMofoExcluirDialogo({
  pacote,
  onAviso,
  onFechar,
}: {
  pacote: PacoteTela | null;
  onAviso: AvisoMofo;
  onFechar: () => void;
}) {
  if (!pacote) return null;
  return (
    <ControleMofoDialogo titulo="Excluir pacote" onFechar={onFechar}>
      <ControleMofoExcluirForm pacote={pacote} onAviso={onAviso} onFechar={onFechar} />
    </ControleMofoDialogo>
  );
}

export function ControleMofoExcluirForm({ pacote, onAviso, onFechar }: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const excluir = async () => {
    setExcluindo(true);
    setErro(null);
    const resultado = await excluirPacoteMofo(pacote.id);
    setExcluindo(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    publicar(true, 'Pacote excluído.');
    onFechar();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-stone-700">
        Excluir o pacote de {pacote.produtoNome} produzido em{' '}
        <span className="font-mono tabular-nums">{formatISODateBr(pacote.dataProducao)}</span>?
        Esta ação não pode ser desfeita.
      </p>
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      <Button
        type="button"
        variant="danger"
        size="lg"
        className={ANEL_FOCO}
        icon="delete"
        disabled={excluindo}
        onClick={() => void excluir()}
      >
        {excluindo ? 'Excluindo…' : 'Excluir'}
      </Button>
    </div>
  );
}
