import type { ReactNode } from 'react';

type PerdaCampoProps = {
  rotulo: string;
  /** `true` quando o conteúdo é um único controle nativo; `false` para grupos (busca, foto). */
  controleUnico?: boolean;
  children: ReactNode;
};

const CLASSE_ROTULO = 'text-xs font-semibold uppercase tracking-wider text-stone-500';

export default function PerdaCampo({ rotulo, controleUnico = true, children }: PerdaCampoProps) {
  const Raiz = controleUnico ? 'label' : 'div';
  return (
    <Raiz className="flex flex-col gap-1">
      <span className={CLASSE_ROTULO}>{rotulo}</span>
      {children}
    </Raiz>
  );
}
