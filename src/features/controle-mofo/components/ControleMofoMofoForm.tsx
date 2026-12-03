'use client';

import { useState } from 'react';
import { mofarPacote } from '@/app/actions/controle-mofo-actions';
import { Button } from '@/components/ui/Button';
import { DateField } from '@/components/ui/DateField';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoFotoCampo, fotoMofoInvalida } from './ControleMofoFotoCampo';
import { useResultadoMofo } from './use-resultado-mofo';

const OBSERVACAO =
  'min-h-24 w-full rounded-[9px] border border-stone-200 bg-white px-3 py-2 text-base text-stone-900 shadow-control focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/35';

type Props = {
  pacote: PacoteTela;
  hoje: string;
  onAviso: AvisoMofo;
  onFechar: () => void;
};

export function ControleMofoMofoForm({ pacote, hoje, onAviso, onFechar }: Props) {
  const publicar = useResultadoMofo(onAviso);
  const [dataMofo, setDataMofo] = useState(hoje);
  const [observacao, setObservacao] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const salvar = async () => {
    const mensagem = validarMofo(dataMofo, pacote.dataProducao, foto, hoje);
    if (mensagem) {
      setErro(mensagem);
      return;
    }
    setSalvando(true);
    setErro(null);
    const resultado = await mofarPacote(montarMofo(pacote.id, dataMofo, observacao, foto));
    setSalvando(false);
    if (!resultado.success) {
      setErro(resultado.error);
      publicar(false, resultado.error);
      return;
    }
    publicar(true, 'Mofo registrado.');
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
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Data do mofo
        <DateField
          value={dataMofo}
          min={pacote.dataProducao}
          max={hoje}
          widthClass="w-full"
          required
          onChange={(event) => setDataMofo(event.target.value)}
        />
      </label>
      <ControleMofoFotoCampo inputId={`foto-mofo-${pacote.id}`} onChange={setFoto} />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700" htmlFor={`obs-mofo-${pacote.id}`}>
        Observação
        <textarea
          id={`obs-mofo-${pacote.id}`}
          value={observacao}
          onChange={(event) => setObservacao(event.target.value)}
          className={`${OBSERVACAO} ${ANEL_FOCO}`}
        />
      </label>
      {erro ? <p role="alert" className="text-sm text-danger-fg">{erro}</p> : null}
      <Button type="submit" size="lg" variant="danger" className={ANEL_FOCO} disabled={salvando}>
        {salvando ? 'Salvando…' : 'Salvar'}
      </Button>
    </form>
  );
}

function validarMofo(dataMofo: string, dataProducao: string, foto: File | null, hoje: string): string | null {
  const dataErro = new ControleMofoDurabilidade().validarMofo(dataMofo, dataProducao, hoje);
  if (dataErro) return dataErro;
  return foto ? fotoMofoInvalida(foto) : null;
}

function montarMofo(pacoteId: string, dataMofo: string, observacao: string, foto: File | null): FormData {
  const dados = new FormData();
  dados.set('pacoteId', pacoteId);
  dados.set('dataMofo', dataMofo);
  dados.set('observacao', observacao);
  if (foto) dados.set('foto', foto);
  return dados;
}
