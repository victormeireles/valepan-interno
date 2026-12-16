import Link from 'next/link';
import type { ReactNode } from 'react';
import { PresencaAtualidade } from '@/domain/pessoas/ponto/presenca-atualidade';
import type { PresencaResumo } from '@/lib/services/pessoas-presenca-consulta';
import { PresencaExibicao } from './presenca-exibicao';

const atualidade = new PresencaAtualidade();
const exibicao = new PresencaExibicao();

export function PresencaAvisoAtualizacao({ resumo }: { resumo: PresencaResumo }) {
  const { sincronizadoEm, agora, erro } = resumo;
  if (!sincronizadoEm || (!erro && !atualidade.atrasada(sincronizadoEm, agora))) return null;
  const minutos = atualidade.minutos(sincronizadoEm, agora);
  return (
    <div role="status" className="flex items-start gap-3 rounded-xl bg-warning-bg px-4 py-3 text-sm text-warning-fg">
      <span className="material-icons text-xl" aria-hidden="true">
        sync_problem
      </span>
      <div className="min-w-0">
        <p className="font-semibold">O ponto não atualiza há {atualidade.duracao(minutos)}</p>
        <p>
          A tela mostra a situação de {exibicao.momento(sincronizadoEm, agora)}. Quem bateu depois disso ainda não aparece.
        </p>
        {erro ? <p className="mt-1 break-words text-xs">Última falha: {erro}</p> : null}
      </div>
    </div>
  );
}

export function PresencaPendencias({ sugestoes, semVinculo }: { sugestoes: number; semVinculo: number }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      {sugestoes > 0 ? (
        <PendenciaLink href="/pessoas/faltas" icon="event_busy">
          {sugestoes === 1 ? '1 falta sugerida para revisar' : `${sugestoes} faltas sugeridas para revisar`}
        </PendenciaLink>
      ) : null}
      <PendenciaLink href="/pessoas/ponto-vinculos" icon={semVinculo > 0 ? 'link_off' : 'link'}>
        {semVinculo === 0
          ? 'Vínculos do ponto'
          : semVinculo === 1
            ? '1 ativo sem ponto vinculado'
            : `${semVinculo} ativos sem ponto vinculado`}
      </PendenciaLink>
    </div>
  );
}

function PendenciaLink({ href, icon, children }: { href: string; icon: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-default bg-surface px-3.5 text-sm font-medium text-text-strong shadow-control hover:border-stone-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
    >
      <span className="material-icons text-lg text-text-muted" aria-hidden="true">
        {icon}
      </span>
      {children}
      <span className="material-icons ml-auto text-lg text-text-muted" aria-hidden="true">
        chevron_right
      </span>
    </Link>
  );
}
