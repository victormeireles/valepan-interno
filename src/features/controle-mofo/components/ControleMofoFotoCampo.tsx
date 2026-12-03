'use client';

import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';

const durabilidade = new ControleMofoDurabilidade();

type Props = {
  inputId: string;
  onChange: (file: File | null) => void;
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

export function ControleMofoFotoCampo({ inputId, onChange }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-stone-700">
        Foto
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/jpeg,.jpg,.jpeg"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
        className={`${ANEL_FOCO} block min-h-11 w-full text-sm text-stone-700 file:mr-3 file:min-h-11 file:rounded-[9px] file:border-0 file:bg-amber-600 file:px-3 file:text-sm file:font-medium file:text-white`}
      />
      <p className="text-xs text-stone-500">Opcional. JPG de até 4 MB.</p>
    </div>
  );
}
