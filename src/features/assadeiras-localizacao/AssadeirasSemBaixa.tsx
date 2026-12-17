import type {
  AssadeiraEtapaParada,
  AssadeiraLocalizacaoPrazos,
  AssadeiraSemBaixa,
} from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { formatISODateBrNoYear } from '@/lib/utils/date-utils';
import { formatarAssadeiras } from './assadeiras-situacoes';

const ETAPA_ROTULO: Record<AssadeiraEtapaParada, string> = {
  forno: 'sem forno',
  embalagem: 'sem embalagem',
};

/** OPs paradas há tempo demais: contam como livres, mas pedem conferência. */
type AssadeirasSemBaixaProps = {
  itens: AssadeiraSemBaixa[];
  prazos: AssadeiraLocalizacaoPrazos;
};

export function AssadeirasSemBaixa({ itens, prazos }: AssadeirasSemBaixaProps) {
  if (itens.length === 0) return null;
  return (
    <details className="rounded-xl border border-warning-border bg-warning-bg px-4 py-3 text-sm">
      <summary className="cursor-pointer font-medium text-warning-fg">
        {itens.length === 1 ? '1 lançamento esquecido' : `${itens.length} lançamentos esquecidos`}
      </summary>
      <p className="mt-2 text-text-muted">
        Sem forno há mais de {prazos.fornoHoras}h ou sem embalagem há mais de{' '}
        {prazos.embalagemHoras}h. Essas assadeiras contam como livres; finalize a etapa na OP para tirar da lista.
      </p>
      <ul className="mt-2 divide-y divide-warning-border">
        {itens.map((item) => (
          <li
            key={`${item.ordemId}-${item.etapa}`}
            className="flex flex-wrap justify-between gap-x-4 py-1.5"
          >
            <span className="text-text-strong">
              {item.produtoNome}
              <span className="text-text-muted">
                {' '}
                · {item.assadeiraNome} · OP de {formatISODateBrNoYear(item.dataProducao)}
              </span>
            </span>
            <span className="tabular-nums text-text-muted">
              <strong className="font-mono text-text-strong">
                {formatarAssadeiras(item.quantidade)}
              </strong>{' '}
              {ETAPA_ROTULO[item.etapa]}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
