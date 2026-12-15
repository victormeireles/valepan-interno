import type { ReactNode } from 'react';
import { formatIntPtBrOrDash } from '@/domain/realizado/hourly-quantity-metrics';

const TROCAS_EM_DESTAQUE = 3;

/** troca | hora | acum. — setups à esquerda do valor da hora. */
export function FaixaProdutosHora({
  produtos,
  hora,
  acum,
}: {
  produtos: ReactNode;
  hora: ReactNode;
  acum: ReactNode;
}) {
  return (
    <div className="flex w-full min-w-0 items-baseline gap-1 whitespace-nowrap tabular-nums">
      <span className="w-10 shrink-0 text-right">{produtos}</span>
      <div className="flex min-w-0 flex-1 items-baseline">
        <div className="min-w-0 flex-1 border-r border-stone-200 pr-1.5 text-right">{hora}</div>
        <div className="min-w-0 flex-1 pl-1.5 text-left">{acum}</div>
      </div>
    </div>
  );
}

export function RotuloHoraComProdutos({ className }: { className: string }) {
  return (
    <FaixaProdutosHora
      produtos={
        <span className={className} title="Produtos que entraram nesta hora">
          troca
        </span>
      }
      hora={<span className={className}>hora</span>}
      acum={<span className={className}>acum.</span>}
    />
  );
}

export function QuantidadeHoraComProdutos({
  produtos,
  quantidade,
  acumulado,
  quantidadeClassName,
  acumuladoClassName,
}: {
  produtos: number;
  quantidade: number;
  acumulado: number;
  quantidadeClassName: string;
  acumuladoClassName: string;
}) {
  return (
    <FaixaProdutosHora
      produtos={
        <span
          className={[
            'text-[11px] sm:text-xs',
            produtos >= TROCAS_EM_DESTAQUE
              ? 'font-semibold text-amber-800'
              : 'font-medium text-stone-500',
          ].join(' ')}
          title={tituloTrocas(produtos)}
        >
          {produtos > 0 ? formatIntPtBrOrDash(produtos) : ''}
        </span>
      }
      hora={<span className={quantidadeClassName}>{formatIntPtBrOrDash(quantidade)}</span>}
      acum={<span className={acumuladoClassName}>{formatIntPtBrOrDash(acumulado)}</span>}
    />
  );
}

function tituloTrocas(trocas: number): string | undefined {
  if (trocas <= 0) return undefined;
  const unidade = trocas === 1 ? 'troca' : 'trocas';
  return `${trocas} ${unidade}: produtos que entraram nesta hora`;
}
