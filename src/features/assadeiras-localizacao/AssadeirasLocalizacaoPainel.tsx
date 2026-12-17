'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Toolbar } from '@/components/ui/Toolbar';
import type { AssadeirasLocalizacaoCarregada } from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { formatBrazilHourMinuteLabel } from '@/lib/utils/date-utils';
import { AssadeiraTipoLinha } from './AssadeiraTipoLinha';
import { AssadeirasSemBaixa } from './AssadeirasSemBaixa';
import { ASSADEIRAS_SITUACOES, formatarAssadeiras, somarSituacao } from './assadeiras-situacoes';

const ATUALIZACAO_MS = 60_000;

type AssadeirasLocalizacaoPainelProps = {
  localizacao: AssadeirasLocalizacaoCarregada;
  atualizadoEm: string;
};

export function AssadeirasLocalizacaoPainel({
  localizacao,
  atualizadoEm,
}: AssadeirasLocalizacaoPainelProps) {
  const router = useRouter();
  const { linhas, semBaixa, prazos } = localizacao;

  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), ATUALIZACAO_MS);
    return () => window.clearInterval(id);
  }, [router]);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 pb-8 pt-2">
      <Toolbar
        title="Assadeiras"
        sticky={false}
        flush
        resumo={`Atualizado às ${formatBrazilHourMinuteLabel(new Date(atualizadoEm))}`}
      />
      {linhas.length === 0 ? (
        <Card>
          <EmptyState icon="grid_on" title="Nenhuma assadeira cadastrada" />
        </Card>
      ) : (
        <>
          <ResumoSituacoes localizacao={localizacao} />
          <Card padding="none" className="overflow-hidden">
            <ul className="divide-y divide-border-default">
              {linhas.map((linha) => (
                <AssadeiraTipoLinha key={linha.id} linha={linha} />
              ))}
            </ul>
          </Card>
        </>
      )}
      <AssadeirasSemBaixa itens={semBaixa} prazos={prazos} />
    </div>
  );
}

function ResumoSituacoes({ localizacao }: { localizacao: AssadeirasLocalizacaoCarregada }) {
  return (
    <dl className="grid grid-cols-3 gap-2 sm:gap-4">
      {ASSADEIRAS_SITUACOES.map((situacao) => (
        <div
          key={situacao.chave}
          className="rounded-xl border border-border-default bg-surface px-3 py-3 shadow-control sm:px-5 sm:py-4"
        >
          <dt className="flex items-center gap-1.5 text-xs font-medium text-text-muted sm:text-sm">
            <span className={`size-2.5 shrink-0 rounded-full ${situacao.corClasse}`} aria-hidden="true" />
            {situacao.titulo}
          </dt>
          <dd className="mt-1 font-mono text-2xl font-bold tabular-nums text-text-strong sm:text-4xl">
            {formatarAssadeiras(somarSituacao(localizacao.linhas, situacao.chave))}
          </dd>
          {situacao.prontas ? (
            <dd className="mt-1 text-xs text-text-strong sm:text-sm">
              <strong className="font-mono tabular-nums">
                {formatarAssadeiras(somarSituacao(localizacao.linhas, situacao.prontas.chave))}
              </strong>{' '}
              {situacao.prontas.titulo}
            </dd>
          ) : null}
          <dd className="mt-1 hidden text-xs text-text-muted sm:block">
            {situacao.prontas?.prazo(localizacao.prazos) ?? situacao.descricao}
          </dd>
        </div>
      ))}
    </dl>
  );
}
