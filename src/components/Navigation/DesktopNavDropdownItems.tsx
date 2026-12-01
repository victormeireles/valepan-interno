'use client';

import Link from 'next/link';
import type { MainNavChild, MainNavLink } from '@/config/main-nav-config';
import {
  DROPDOWN_GROUP_LABEL_CLASS,
  DROPDOWN_ITEM_ICON_CLASS,
  dropdownItemState,
  dropdownNestedItemState,
} from '@/components/Navigation/main-nav-styles';

type DesktopNavDropdownItemsProps = {
  children: MainNavChild[];
  pathname: string;
  onNavigate: () => void;
};

function DropdownMenuLink({
  item,
  pathname,
  nested,
  onNavigate,
}: {
  item: MainNavLink;
  pathname: string;
  nested: boolean;
  onNavigate: () => void;
}) {
  const active = item.match(pathname);
  return (
    <li role="none">
      <Link
        href={item.href}
        role="menuitem"
        className={nested ? dropdownNestedItemState(active) : dropdownItemState(active)}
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

/** Itens do dropdown: links diretos e subgrupos (rótulo do setor + links recuados). */
export default function DesktopNavDropdownItems({
  children,
  pathname,
  onNavigate,
}: DesktopNavDropdownItemsProps) {
  return (
    <>
      {children.map((child) => {
        if (child.type === 'link') {
          return (
            <DropdownMenuLink
              key={child.href}
              item={child}
              pathname={pathname}
              nested={false}
              onNavigate={onNavigate}
            />
          );
        }

        return (
          <li key={child.id} role="presentation">
            <div className={DROPDOWN_GROUP_LABEL_CLASS}>
              <span className={DROPDOWN_ITEM_ICON_CLASS} aria-hidden="true">
                {child.icon}
              </span>
              <span>{child.label}</span>
            </div>
            <ul role="none">
              {child.children.map((nestedChild) =>
                nestedChild.type === 'link' ? (
                  <DropdownMenuLink
                    key={nestedChild.href}
                    item={nestedChild}
                    pathname={pathname}
                    nested
                    onNavigate={onNavigate}
                  />
                ) : null,
              )}
            </ul>
          </li>
        );
      })}
    </>
  );
}
