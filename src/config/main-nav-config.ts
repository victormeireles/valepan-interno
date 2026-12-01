import {
  INSUMOS_NAV_GROUP,
  MANUTENCAO_NAV_GROUP,
  PESSOAS_NAV_GROUP,
} from './main-nav-gestao-groups';
import {
  PAINEIS_NAV_GROUP,
  PLANEJAMENTO_NAV_GROUP,
  PRODUCAO_NAV_GROUP,
} from './main-nav-operacao-groups';
import type { MainNavEntry } from './main-nav-types';

export { flattenMainNavLinks } from './main-nav-types';
export type {
  MainNavChild,
  MainNavEntry,
  MainNavGroup,
  MainNavLink,
} from './main-nav-types';

export const MAIN_NAV_ENTRIES: MainNavEntry[] = [
  {
    type: 'link',
    href: '/',
    label: 'Início',
    icon: 'home',
    match: (pathname) => pathname === '/',
  },
  PRODUCAO_NAV_GROUP,
  PLANEJAMENTO_NAV_GROUP,
  PAINEIS_NAV_GROUP,
  INSUMOS_NAV_GROUP,
  PESSOAS_NAV_GROUP,
  MANUTENCAO_NAV_GROUP,
  {
    type: 'link',
    href: '/config',
    label: 'Configurações',
    icon: 'settings',
    moduloId: 'interno_config',
    match: (pathname) => pathname === '/config' || pathname.startsWith('/config/'),
  },
];
