'use client';

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { aplicarMascaraData, brParaIso, isoParaBr } from './evolucao-data-br';

type Props = {
  label: string;
  valorIso: string;
  onChange: (iso: string) => void;
  onInvalida: (invalida: boolean) => void;
};

export function EvolucaoDataCampo({ label, valorIso, onChange, onInvalida }: Props) {
  const [texto, setTexto] = useState(() => isoParaBr(valorIso));
  const invalida = texto.length === 10 && brParaIso(texto) == null;

  useEffect(() => {
    setTexto(isoParaBr(valorIso));
  }, [valorIso]);

  useEffect(() => {
    onInvalida(invalida);
  }, [invalida, onInvalida]);

  function aoDigitar(bruto: string) {
    const formatado = aplicarMascaraData(bruto);
    setTexto(formatado);
    if (formatado === '') onChange('');
    const iso = brParaIso(formatado);
    if (iso) onChange(iso);
  }

  return (
    <Input
      label={label}
      inputMode="numeric"
      autoComplete="off"
      lang="pt-BR"
      placeholder="dd/mm/aaaa"
      value={texto}
      error={invalida ? 'Use dd/mm/aaaa.' : undefined}
      onChange={(event) => aoDigitar(event.target.value)}
    />
  );
}
