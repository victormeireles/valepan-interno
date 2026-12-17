'use client';

import { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { SuspensaoPeriodo } from '@/domain/pessoas/suspensao-periodo';

type Props = { onDatas: (datas: string[]) => void };

type Leitura = { datas: string[]; texto: string; erro: string };

const suspensao = new SuspensaoPeriodo();

/** Suspensão sem falta de origem: início e número de dias, com as datas antes de salvar. */
export function SuspensaoAvulsaCampos({ onDatas }: Props) {
  const [dias, setDias] = useState('');
  const [inicio, setInicio] = useState('');
  const leitura = useMemo(() => ler(dias, inicio), [dias, inicio]);

  useEffect(() => {
    onDatas(leitura.datas);
  }, [leitura, onDatas]);

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Input
          name="suspensaoInicio"
          label="Começa em"
          type="date"
          required
          value={inicio}
          onChange={(event) => setInicio(event.target.value)}
        />
        <Input
          name="suspensaoDias"
          label="Dias de suspensão"
          type="number"
          inputMode="numeric"
          min={1}
          max={SuspensaoPeriodo.maximoDias}
          step={1}
          required
          value={dias}
          onChange={(event) => setDias(event.target.value)}
        />
      </div>
      <p className={leitura.erro ? 'text-xs text-danger-fg' : 'text-xs text-stone-600'} aria-live="polite">
        {leitura.erro || leitura.texto || 'Conta só dias de trabalho.'}
      </p>
    </div>
  );
}

function ler(dias: string, inicio: string): Leitura {
  const vazia = { datas: [], texto: '', erro: '' };
  if (!dias || !inicio) return vazia;
  try {
    const pedido = suspensao.lerAvulsa({ dias, inicio });
    if (!pedido) return vazia;
    return { datas: suspensao.datas(pedido), texto: `${suspensao.resumo(pedido)} Conta só dias de trabalho.`, erro: '' };
  } catch (error) {
    return { ...vazia, erro: error instanceof Error ? error.message : 'Suspensão inválida.' };
  }
}
