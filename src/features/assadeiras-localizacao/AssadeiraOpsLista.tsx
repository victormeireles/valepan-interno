import type { AssadeiraOpOcupacao } from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { formatISODateBrNoYear } from '@/lib/utils/date-utils';
import { formatarAssadeiras } from './assadeiras-situacoes';

export function AssadeiraOpsLista({ id, ops }: { id: string; ops: AssadeiraOpOcupacao[] }) {
  return (
    <ul id={id} className="border-t border-border-default bg-surface-sunken px-4 py-2">
      {ops.map((op) => (
        <li
          key={op.ordemId}
          className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-1.5 text-sm"
        >
          <span className="min-w-0 text-text-strong">
            {op.produtoNome}
            <span className="text-text-muted">
              {op.observacao ? ` · ${op.observacao}` : ''} · OP de{' '}
              {formatISODateBrNoYear(op.dataProducao)}
            </span>
          </span>
          <span className="flex gap-4 tabular-nums text-text-muted">
            <Quantidade valor={op.aguardandoForno} prontas={op.prontasParaAssar} rotulo="falta assar" />
            <Quantidade
              valor={op.aguardandoEmbalagem}
              prontas={op.prontasParaEmbalar}
              rotulo="falta embalar"
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

type QuantidadeProps = { valor: number; prontas: number; rotulo: string };

function Quantidade({ valor, prontas, rotulo }: QuantidadeProps) {
  if (valor === 0) return null;
  return (
    <span>
      <strong className="font-mono text-text-strong">{formatarAssadeiras(valor)}</strong> {rotulo} (
      {formatarAssadeiras(prontas)} {prontas === 1 ? 'pronta' : 'prontas'})
    </span>
  );
}
