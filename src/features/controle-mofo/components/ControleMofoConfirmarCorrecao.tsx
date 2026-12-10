'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import type { ControleMofoActionResult } from '@/app/actions/controle-mofo-actions';
import { useResultadoMofo } from './use-resultado-mofo';

type Props = {
  pacote: PacoteTela;
  texto: string;
  rotulo: string;
  sucesso: string;
  executar: () => Promise<ControleMofoActionResult<null>>;
  onAviso: AvisoMofo;
  onFechar: () => void;
};

export function ControleMofoConfirmarCorrecao({
  pacote,
  texto,
  rotulo,
  sucesso,
  executar,
  onAviso,
  onFechar,
}: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const confirmar = async () => {
    setOcupado(true);
    setErro(null);
    const resultado = await executar();
    setOcupado(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    publicar(true, sucesso);
    onFechar();
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-stone-700">
        {pacote.produtoNome}{' · '}
        <span className="font-mono tabular-nums">{formatISODateBr(pacote.dataProducao)}</span>
      </p>
      <p className="text-sm text-stone-700">{texto}</p>
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="lg" variant="secondary" className={ANEL_FOCO} disabled={ocupado} onClick={onFechar}>
          Voltar
        </Button>
        <Button type="button" size="lg" className={ANEL_FOCO} disabled={ocupado} onClick={() => void confirmar()}>
          {ocupado ? 'Salvando…' : rotulo}
        </Button>
      </div>
    </div>
  );
}
