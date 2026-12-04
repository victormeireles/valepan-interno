'use client';

import { useState } from 'react';
import { excluirPacoteMofo } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { useResultadoMofo } from './use-resultado-mofo';

type Props = {
  pacote: PacoteTela;
  onAviso: AvisoMofo;
  onFechar: () => void;
};

export function ControleMofoExcluirPacoteForm({ pacote, onAviso, onFechar }: Props) {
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
        Excluir {pacote.produtoNome} de{' '}
        <span className="font-mono tabular-nums">{formatISODateBr(pacote.dataProducao)}</span>
        ? Esta ação não pode ser desfeita.
      </p>
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="lg" variant="secondary" className={ANEL_FOCO} disabled={excluindo} onClick={onFechar}>
          Cancelar
        </Button>
        <Button type="button" size="lg" variant="danger" className={ANEL_FOCO} disabled={excluindo} onClick={() => void excluir()}>
          {excluindo ? 'Excluindo…' : 'Excluir'}
        </Button>
      </div>
    </div>
  );
}
