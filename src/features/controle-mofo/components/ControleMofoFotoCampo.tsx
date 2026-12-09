'use client';

import { useState } from 'react';
import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';

const durabilidade = new ControleMofoDurabilidade();

type Props = {
  inputId: string;
  onChange: (file: File | null) => void;
  dica?: string;
};

export function fotoMofoInvalida(file: File): string | null {
  const tamanho = durabilidade.validarFoto(file.size);
  if (tamanho) return tamanho;
  if (fotoJpeg(file)) return null;
  return 'Use uma foto JPG.';
}

function fotoJpeg(file: File): boolean {
  if (!file.type) return /\.jpe?g$/i.test(file.name);
  return file.type === 'image/jpeg' || file.type === 'image/jpg';
}

export function ControleMofoFotoCampo({
  inputId,
  onChange,
  dica = 'Opcional. JPG de até 4 MB. A foto é reduzida ao salvar.',
}: Props) {
  const [nome, setNome] = useState<string | null>(null);
  const dicaId = `${inputId}-dica`;

  const escolher = (arquivo: File | null) => {
    setNome(arquivo?.name ?? null);
    onChange(arquivo);
  };

  return (
    <div className="flex flex-col items-start gap-1.5">
      <span className="text-sm font-medium text-stone-700">Foto</span>
      <label
        htmlFor={inputId}
        className={`${ANEL_FOCO} inline-flex min-h-11 cursor-pointer items-center rounded-[9px] bg-amber-600 px-4 text-sm font-medium text-white hover:bg-amber-700`}
      >
        Escolher foto
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/jpeg,.jpg,.jpeg"
        aria-describedby={dicaId}
        onChange={(event) => escolher(event.target.files?.[0] ?? null)}
        className="sr-only"
      />
      <p id={dicaId} className="text-xs text-stone-500">
        {nome ?? dica}
      </p>
    </div>
  );
}
