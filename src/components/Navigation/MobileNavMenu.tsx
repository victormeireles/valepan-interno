'use client';

import Link from 'next/link';
import { useState } from 'react';
import type {
  MainNavEntry,
  MainNavGroup,
  MainNavLink,
} from '@/config/main-nav-config';

type MobileNavMenuProps = {
  pathname: string;
  entries: MainNavEntry[];
  onNavigate: () => void;
};

/** 0 = raiz, 1 = filho do grupo, 2 = link dentro de subgrupo. */
type MobileNavDepth = 0 | 1 | 2;

const ROW_PADDING_BY_DEPTH: Record<MobileNavDepth, string> = {
  0: 'px-3 py-2.5',
  1: 'py-2 pl-10 pr-3',
  2: 'py-2 pl-14 pr-3',
};

function nextDepth(depth: MobileNavDepth): MobileNavDepth {
  return depth === 0 ? 1 : 2;
}

function MobileNavLink({
  item,
  active,
  onNavigate,
  depth = 0,
}: {
  item: MainNavLink;
  active: boolean;
  onNavigate: () => void;
  depth?: MobileNavDepth;
}) {
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={[
        'flex min-h-11 items-center gap-3 rounded-[9px] text-sm font-medium tracking-[-0.004em] transition-colors duration-[130ms]',
        ROW_PADDING_BY_DEPTH[depth],
        active ? 'bg-amber-50 text-amber-900' : 'text-stone-700 hover:bg-stone-50',
      ].join(' ')}
    >
      <span
        className={[
          'material-icons text-xl',
          active ? 'text-accent' : 'text-stone-500',
        ].join(' ')}
        aria-hidden="true"
      >
        {item.icon}
      </span>
      {item.label}
    </Link>
  );
}

function MobileNavGroup({
  group,
  pathname,
  onNavigate,
  depth = 0,
}: {
  group: MainNavGroup;
  pathname: string;
  onNavigate: () => void;
  depth?: MobileNavDepth;
}) {
  const active = group.match(pathname);
  const [expanded, setExpanded] = useState(false);
  const showChildren = expanded || active;
  const childDepth = nextDepth(depth);

  return (
    <li>
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        className={[
          'flex min-h-11 w-full items-center gap-3 rounded-[9px] text-left text-sm font-medium tracking-[-0.004em] transition-colors duration-[130ms]',
          ROW_PADDING_BY_DEPTH[depth],
          active ? 'bg-amber-50 text-amber-900' : 'text-stone-700 hover:bg-stone-50',
        ].join(' ')}
        aria-expanded={showChildren}
      >
        <span
          className={[
            'material-icons text-xl',
            active ? 'text-accent' : 'text-stone-500',
          ].join(' ')}
          aria-hidden="true"
        >
          {group.icon}
        </span>
        <span className="flex-1">{group.label}</span>
        <span
          className={[
            'material-icons text-xl text-stone-400 transition-transform duration-[130ms]',
            expanded ? 'rotate-180' : '',
          ].join(' ')}
          aria-hidden="true"
        >
          expand_more
        </span>
      </button>

      {showChildren ? (
        <ul className="mt-1 space-y-0.5">
          {group.children.map((child) =>
            child.type === 'group' ? (
              <MobileNavGroup
                key={child.id}
                group={child}
                pathname={pathname}
                onNavigate={onNavigate}
                depth={childDepth}
              />
            ) : (
              <li key={child.href}>
                <MobileNavLink
                  item={child}
                  active={child.match(pathname)}
                  onNavigate={onNavigate}
                  depth={childDepth}
                />
              </li>
            ),
          )}
        </ul>
      ) : null}
    </li>
  );
}

export default function MobileNavMenu({
  pathname,
  entries,
  onNavigate,
}: MobileNavMenuProps) {
  return (
    <nav aria-label="Principal mobile" className="flex-1 overflow-y-auto p-3">
      <ul className="space-y-1">
        {entries.map((entry) => {
          if (entry.type === 'link') {
            return (
              <li key={entry.href}>
                <MobileNavLink
                  item={entry}
                  active={entry.match(pathname)}
                  onNavigate={onNavigate}
                />
              </li>
            );
          }

          return (
            <MobileNavGroup
              key={entry.id}
              group={entry}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          );
        })}
      </ul>
    </nav>
  );
}
