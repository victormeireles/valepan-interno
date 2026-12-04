'use client';

import { useEffect, useState } from 'react';
import { controlInputClassName } from '@/components/ui/input-class-name';
import { formatISODateBr } from '@/lib/utils/date-utils';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { lerDataBr, mascararDataBr } from '@/features/controle-mofo/controle-mofo-data';

type Props = {
  value: string;
  onChange: (iso: string) => void;
  id?: string;
};

export function ControleMofoDataCampo({ value, onChange, id }: Props) {
  const [texto, setTexto] = useState(() => exibir(value));

  useEffect(() => {
    setTexto(exibir(value));
  }, [value]);

  const digitar = (bruto: string) => {
    const mascarado = mascararDataBr(bruto);
    setTexto(mascarado);
    if (mascarado === '') {
      onChange('');
      return;
    }
    const iso = lerDataBr(mascarado);
    if (iso) onChange(iso);
  };

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="dd/mm/aaaa"
      maxLength={10}
      value={texto}
      onChange={(event) => digitar(event.target.value)}
      className={`${ANEL_FOCO} ${controlInputClassName({ numeric: true, className: 'w-full' })}`}
    />
  );
}

function exibir(iso: string): string {
  return iso ? formatISODateBr(iso) : '';
}
