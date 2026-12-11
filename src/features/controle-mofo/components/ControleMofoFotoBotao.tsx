type Props = {
  icon: string;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
};

export function ControleMofoFotoBotao({ icon, label, onClick, disabled = false, title }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title ?? label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={classeBotao(disabled)}
    >
      <span className="material-icons text-[22px]" aria-hidden="true">{icon}</span>
    </button>
  );
}

function classeBotao(disabled: boolean): string {
  const base = [
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
    'ring-1 ring-white/15',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
    'focus-visible:ring-offset-2 focus-visible:ring-offset-stone-900',
  ].join(' ');
  if (disabled) return `${base} cursor-not-allowed bg-[rgb(28_25_23/0.4)] text-stone-400`;
  return `${base} cursor-pointer bg-[rgb(28_25_23/0.72)] text-stone-50 transition-[background-color] duration-150 hover:bg-[rgb(28_25_23/0.9)]`;
}
