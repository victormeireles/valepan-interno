import type { ReactNode } from 'react';

/** Ritmo e gargalo dividem a linha; sem largura, ou sem um deles, cada um ocupa tudo. */
export default function EtapaRitmoGargaloLinha({
  gargalo,
  children,
}: {
  gargalo: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap gap-3 empty:hidden [&>*]:min-w-0 [&>*]:flex-[1_1_17rem]">
      {children}
      {gargalo}
    </div>
  );
}
