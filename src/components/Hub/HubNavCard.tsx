import Link from 'next/link';
import type { HubNavItem } from '@/components/Hub/hub-nav-config';
import { preposicaoComTitulo } from '@/components/Hub/hub-nav-artigo';

interface HubNavCardProps {
  item: HubNavItem;
}

const ACTION_LINK_BASE_CLASS =
  'inline-flex min-h-11 flex-1 items-center justify-center rounded-[9px] px-3 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 ease-out active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2';

function HubNavCardContent({ item }: HubNavCardProps) {
  return (
    <>
      <span
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800"
        aria-hidden="true"
      >
        <span className="material-icons text-[26px]">{item.icon}</span>
      </span>

      <div className="flex flex-1 flex-col gap-1">
        <h3 className="text-lg font-semibold tracking-tight text-text-strong">
          {item.title}
        </h3>
        <p className="text-sm leading-relaxed text-text-muted">{item.description}</p>
      </div>
    </>
  );
}

function DualLinkHubNavCard({ item, perdasHref }: { item: HubNavItem; perdasHref: string }) {
  return (
    <article className="flex flex-col gap-3.5 rounded-xl border border-border-default bg-surface p-5 shadow-control sm:p-6">
      <HubNavCardContent item={item} />

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Link
          href={item.href}
          aria-label={`Acessar Produção ${preposicaoComTitulo(item.title)}`}
          className={`${ACTION_LINK_BASE_CLASS} bg-amber-600 text-white shadow-xs hover:bg-amber-700`}
        >
          Produção
        </Link>
        <Link
          href={perdasHref}
          aria-label={`Acessar Perdas ${preposicaoComTitulo(item.title)}`}
          className={`${ACTION_LINK_BASE_CLASS} border border-stone-300 bg-surface text-stone-700 shadow-control hover:border-stone-400 hover:bg-stone-50 hover:text-text-strong`}
        >
          Perdas
        </Link>
      </div>
    </article>
  );
}

export function HubNavCard({ item }: HubNavCardProps) {
  if (item.perdasHref) {
    return <DualLinkHubNavCard item={item} perdasHref={item.perdasHref} />;
  }

  return (
    <Link
      href={item.href}
      aria-label={`Acessar ${item.title}`}
      className="group flex min-h-11 flex-col gap-3.5 rounded-xl border border-border-default bg-surface p-5 shadow-control transition-[box-shadow,border-color,transform] duration-[180ms] ease-out hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md sm:p-6"
    >
      <HubNavCardContent item={item} />

      <span className="inline-flex items-center gap-1 text-sm font-semibold text-text-muted transition-colors duration-[180ms] group-hover:text-accent">
        Acessar
        <span className="material-icons text-lg" aria-hidden="true">
          arrow_forward
        </span>
      </span>
    </Link>
  );
}
