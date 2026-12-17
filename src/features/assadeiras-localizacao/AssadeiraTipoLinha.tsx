'use client';

import { useState } from 'react';
import AssadeiraNomeBadge from '@/components/Realizado/etapa/AssadeiraNomeBadge';
import type { AssadeiraLocalizacaoLinha } from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { AssadeiraOpsLista } from './AssadeiraOpsLista';
import { ASSADEIRAS_SITUACOES, formatarAssadeiras } from './assadeiras-situacoes';

const GRADE =
  'grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3 text-left md:grid-cols-[9rem_minmax(0,1fr)_22rem_1.5rem]';

export function AssadeiraTipoLinha({ linha }: { linha: AssadeiraLocalizacaoLinha }) {
  const [aberta, setAberta] = useState(false);
  const temOps = linha.ops.length > 0;
  const detalheId = `assadeira-ops-${linha.id}`;

  return (
    <li>
      <button
        type="button"
        disabled={!temOps}
        aria-expanded={temOps ? aberta : undefined}
        aria-controls={temOps ? detalheId : undefined}
        onClick={() => setAberta((atual) => !atual)}
        className={`${GRADE} transition-colors enabled:hover:bg-surface-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring`}
      >
        <span className="flex min-w-0 flex-col items-start gap-1">
          <AssadeiraNomeBadge nome={linha.nome} corHex={linha.corHex ?? undefined} />
          <span className="text-xs tabular-nums text-text-muted">
            {formatarAssadeiras(linha.total)} cadastradas
          </span>
        </span>
        <span
          className={`material-icons text-xl text-text-muted transition-transform md:order-last ${aberta ? 'rotate-180' : ''} ${temOps ? '' : 'invisible'}`}
          aria-hidden="true"
        >
          expand_more
        </span>
        <BarraSituacoes linha={linha} />
        <NumerosSituacoes linha={linha} />
        {linha.excedente > 0 ? (
          <span className="col-span-full text-xs font-medium text-warning-fg md:order-last">
            {formatarAssadeiras(linha.excedente)} em uso acima da quantidade cadastrada
          </span>
        ) : null}
      </button>
      {temOps && aberta ? <AssadeiraOpsLista id={detalheId} ops={linha.ops} /> : null}
    </li>
  );
}

function BarraSituacoes({ linha }: { linha: AssadeiraLocalizacaoLinha }) {
  return (
    <span
      className="col-span-full flex h-3 gap-0.5 overflow-hidden rounded-full bg-stone-100 md:col-span-1"
      aria-hidden="true"
    >
      {segmentosDaBarra(linha).map(({ chave, corClasse, valor }) => (
        <span key={chave} className={corClasse} style={{ flexGrow: valor, flexBasis: 0 }} />
      ))}
    </span>
  );
}

/** Prontas em cor cheia; as que ainda fermentam ou esfriam em cor clara. */
function segmentosDaBarra(linha: AssadeiraLocalizacaoLinha) {
  return ASSADEIRAS_SITUACOES.flatMap(({ chave, corClasse, prontas }) => {
    if (!prontas) return [{ chave: chave as string, corClasse, valor: linha[chave] }];
    const valorProntas = linha[prontas.chave];
    return [
      { chave: prontas.chave as string, corClasse, valor: valorProntas },
      { chave, corClasse: prontas.corEsperaClasse, valor: linha[chave] - valorProntas },
    ];
  }).filter(({ valor }) => valor > 0);
}

function NumerosSituacoes({ linha }: { linha: AssadeiraLocalizacaoLinha }) {
  return (
    <span className="col-span-full grid grid-cols-3 gap-2 md:col-span-1">
      {ASSADEIRAS_SITUACOES.map(({ chave, titulo, prontas }) => (
        <span key={chave} className="flex flex-col md:items-end">
          <span
            className={`font-mono text-lg font-bold tabular-nums ${linha[chave] > 0 ? 'text-text-strong' : 'text-text-muted'}`}
          >
            {formatarAssadeiras(linha[chave])}
          </span>
          <span className="text-xs text-text-muted">{titulo}</span>
          {prontas && linha[chave] > 0 ? (
            <span className="text-xs text-text-strong">
              <strong className="font-mono tabular-nums">
                {formatarAssadeiras(linha[prontas.chave])}
              </strong>{' '}
              {linha[prontas.chave] === 1 ? 'pronta' : 'prontas'}
            </span>
          ) : null}
        </span>
      ))}
    </span>
  );
}
