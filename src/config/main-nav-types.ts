import type { InternoModuloId, NivelModulo } from '@/lib/auth/interno-modulos-catalog';

export type MainNavLink = {
  type: 'link';
  href: string;
  label: string;
  icon: string;
  /** Ausente = sempre visível para quem já passou a porta do app (ex.: Início). */
  moduloId?: InternoModuloId;
  /** Se presente, vale o OR. Senão usa `moduloId`. */
  moduloIds?: InternoModuloId[];
  /** Padrão: ler. Folha exige administrar. */
  nivelMinimo?: NivelModulo;
  match: (pathname: string) => boolean;
};

export type MainNavGroup = {
  type: 'group';
  id: string;
  label: string;
  icon: string;
  match: (pathname: string) => boolean;
  children: MainNavChild[];
};

export type MainNavChild = MainNavLink | MainNavGroup;

export type MainNavEntry = MainNavLink | MainNavGroup;

export const navPathStartsWith =
  (prefix: string) =>
  (pathname: string): boolean =>
    pathname.startsWith(prefix);
