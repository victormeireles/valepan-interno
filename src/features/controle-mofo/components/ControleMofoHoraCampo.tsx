'use client';

import { controlInputClassName } from '@/components/ui/input-class-name';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';

type Props = {
  value: string;
  onChange: (hora: string) => void;
  id?: string;
};

export function ControleMofoHoraCampo({ value, onChange, id }: Props) {
  return (
    <input
      id={id}
      type="time"
      step={60}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${ANEL_FOCO} ${controlInputClassName({ numeric: true, className: 'w-full' })}`}
    />
  );
}
