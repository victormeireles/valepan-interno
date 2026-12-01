import {
  InternoAccessManager,
  type UsuarioAuthzSnapshot,
} from '@/lib/auth/interno-access-manager';
import type { InternoModuloId, NivelModulo } from '@/lib/auth/interno-modulos-catalog';
import type {
  MainNavChild,
  MainNavEntry,
  MainNavGroup,
} from '@/config/main-nav-config';

function linkVisivel(
  link: { moduloId?: InternoModuloId; moduloIds?: InternoModuloId[]; nivelMinimo?: NivelModulo },
  snap: UsuarioAuthzSnapshot,
  manager: InternoAccessManager,
): boolean {
  const minimo = link.nivelMinimo ?? 'ler';
  if (link.moduloIds?.length) {
    return link.moduloIds.some((id) => manager.temModulo(snap, id, minimo));
  }
  if (!link.moduloId) return true;
  return manager.temModulo(snap, link.moduloId, minimo);
}

/** Grupo aninhado não tem módulo próprio: a visibilidade vem dos links. */
function filterGroup(
  group: MainNavGroup,
  snap: UsuarioAuthzSnapshot,
  manager: InternoAccessManager,
): MainNavGroup | null {
  const children = filterChildren(group.children, snap, manager);
  if (children.length === 0) return null;

  return {
    ...group,
    children,
    match: (pathname) => children.some((child) => child.match(pathname)),
  };
}

function filterChildren(
  children: MainNavChild[],
  snap: UsuarioAuthzSnapshot,
  manager: InternoAccessManager,
): MainNavChild[] {
  const filtered: MainNavChild[] = [];

  for (const child of children) {
    if (child.type === 'link') {
      if (linkVisivel(child, snap, manager)) filtered.push(child);
      continue;
    }
    const group = filterGroup(child, snap, manager);
    if (group) filtered.push(group);
  }

  return filtered;
}

export function filterMainNavEntries(
  entries: MainNavEntry[],
  snap: UsuarioAuthzSnapshot,
  manager: InternoAccessManager = new InternoAccessManager(),
): MainNavEntry[] {
  const filtered: MainNavEntry[] = [];

  for (const entry of entries) {
    if (entry.type === 'link') {
      if (linkVisivel(entry, snap, manager)) filtered.push(entry);
      continue;
    }
    const group = filterGroup(entry, snap, manager);
    if (group) filtered.push(group);
  }

  return filtered;
}
