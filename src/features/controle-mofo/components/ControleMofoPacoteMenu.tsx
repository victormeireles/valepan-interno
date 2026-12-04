'use client';

import OverflowMenu from '@/components/OverflowMenu/OverflowMenu';
import OverflowMenuItem from '@/components/OverflowMenu/OverflowMenuItem';

type Props = {
  rotulo: string;
  onEditar: () => void;
  onExcluir: () => void;
};

export function ControleMofoPacoteMenu({ rotulo, onEditar, onExcluir }: Props) {
  return (
    <OverflowMenu ariaLabel={`Ações de ${rotulo}`} menuWidth={160}>
      <OverflowMenuItem icon="edit" label="Editar" onClick={onEditar} />
      <OverflowMenuItem icon="delete" label="Excluir" tone="danger" onClick={onExcluir} />
    </OverflowMenu>
  );
}
