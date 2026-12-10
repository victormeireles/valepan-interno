'use client';

import OverflowMenu from '@/components/OverflowMenu/OverflowMenu';
import OverflowMenuItem from '@/components/OverflowMenu/OverflowMenuItem';

type AcaoMenu = {
  icon: string;
  label: string;
  onClick: () => void;
  tone?: 'danger';
};

type Props = {
  rotulo: string;
  onVerFoto?: () => void;
  onEditar?: () => void;
  onEditarNaoConformidade?: () => void;
  onDesfazerNaoConformidade?: () => void;
  onCancelarEncerramento?: () => void;
  onExcluir?: () => void;
};

export function ControleMofoPacoteMenu(props: Props) {
  const itens = itensDoMenu(props);
  if (itens.length === 0) return null;
  return (
    <OverflowMenu ariaLabel={`Ações de ${props.rotulo}`} menuWidth={248}>
      {itens.map((item) => (
        <OverflowMenuItem
          key={item.label}
          icon={item.icon}
          label={item.label}
          tone={item.tone}
          onClick={item.onClick}
        />
      ))}
    </OverflowMenu>
  );
}

function itensDoMenu(props: Props): AcaoMenu[] {
  return [
    item('photo', 'Ver foto do cadastro', props.onVerFoto),
    item('edit', 'Editar pacote', props.onEditar),
    item('edit_note', 'Editar não conformidade', props.onEditarNaoConformidade),
    item('undo', 'Desfazer não conformidade', props.onDesfazerNaoConformidade),
    item('undo', 'Cancelar encerramento', props.onCancelarEncerramento),
    item('delete', 'Excluir', props.onExcluir, 'danger'),
  ].filter((acao): acao is AcaoMenu => acao != null);
}

function item(
  icon: string,
  label: string,
  onClick: (() => void) | undefined,
  tone?: 'danger',
): AcaoMenu | null {
  if (!onClick) return null;
  return { icon, label, onClick, tone };
}
