'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { MainNavChild, MainNavGroup, MainNavLink } from '@/config/main-nav-config';
import {
  DROPDOWN_FLYOUT_CLASS,
  DROPDOWN_ITEM_ICON_CLASS,
  DROPDOWN_MENU_CLASS,
  dropdownItemState,
} from '@/components/Navigation/main-nav-styles';

type DesktopNavDropdownItemsProps = {
  children: MainNavChild[];
  pathname: string;
  onNavigate: () => void;
};

function DropdownMenuLink({
  item,
  pathname,
  onNavigate,
}: {
  item: MainNavLink;
  pathname: string;
  onNavigate: () => void;
}) {
  return (
    <li role="none">
      <Link
        href={item.href}
        role="menuitem"
        className={dropdownItemState(item.match(pathname))}
        onClick={onNavigate}
      >
        <span className={DROPDOWN_ITEM_ICON_CLASS} aria-hidden="true">
          {item.icon}
        </span>
        <span>{item.label}</span>
      </Link>
    </li>
  );
}

function linksDoGrupo(group: MainNavGroup): MainNavLink[] {
  return group.children.filter((child): child is MainNavLink => child.type === 'link');
}

/** Setor do menu: o próximo nível (Produção, Perdas) abre ao passar o mouse. */
function DropdownFlyout({
  group,
  pathname,
  onNavigate,
}: {
  group: MainNavGroup;
  pathname: string;
  onNavigate: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ativo = group.match(pathname);
  const links = linksDoGrupo(group);

  return (
    <li
      role="none"
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        className={`${dropdownItemState(ativo || open)} justify-between`}
        onClick={() => setOpen(true)}
      >
        <span className="flex items-center gap-2.5">
          <span className={DROPDOWN_ITEM_ICON_CLASS} aria-hidden="true">
            {group.icon}
          </span>
          <span>{group.label}</span>
        </span>
        <span className="material-icons text-base text-stone-400" aria-hidden="true">
          chevron_right
        </span>
      </button>
      {open ? (
        <div className={DROPDOWN_FLYOUT_CLASS}>
          <ul role="menu" aria-label={group.label} className={`${DROPDOWN_MENU_CLASS} min-w-[11rem]`}>
            {links.map((link) => (
              <DropdownMenuLink
                key={link.href}
                item={link}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

/** Itens do dropdown: links diretos e submenus que abrem para o lado. */
export default function DesktopNavDropdownItems({
  children,
  pathname,
  onNavigate,
}: DesktopNavDropdownItemsProps) {
  return (
    <>
      {children.map((child) =>
        child.type === 'link' ? (
          <DropdownMenuLink
            key={child.href}
            item={child}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ) : (
          <DropdownFlyout
            key={child.id}
            group={child}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        ),
      )}
    </>
  );
}
