import type { InternoModuloId } from '@/lib/auth/interno-modulos-catalog';
import { navPathStartsWith, type MainNavGroup } from './main-nav-types';

/** Mesmo conjunto de `MODULOS_MANUTENCAO_ENTRADA` (domínio); literal evita acoplar config ao domínio. */
const MODULOS_MANUTENCAO_ENTRADA_NAV: InternoModuloId[] = [
  'interno_manutencao',
  'interno_fermentacao',
  'interno_forno',
  'interno_embalagem',
];

export const INSUMOS_NAV_GROUP: MainNavGroup = {
  type: 'group',
  id: 'insumos',
  label: 'Insumos',
  icon: 'grain',
  match: (pathname) =>
    pathname.startsWith('/estoque-insumos') ||
    pathname.startsWith('/mapeamento-insumos') ||
    pathname.startsWith('/consumo-insumos') ||
    pathname.startsWith('/sugestao-compras') ||
    pathname.startsWith('/compras-insumos'),
  children: [
    {
      type: 'link',
      href: '/estoque-insumos',
      label: 'Saldos',
      icon: 'inventory',
      moduloId: 'interno_insumos',
      match: navPathStartsWith('/estoque-insumos'),
    },
    {
      type: 'link',
      href: '/consumo-insumos',
      label: 'Consumo',
      icon: 'query_stats',
      moduloId: 'interno_insumos',
      match: navPathStartsWith('/consumo-insumos'),
    },
    {
      type: 'link',
      href: '/sugestao-compras',
      label: 'Sugestão de compra',
      icon: 'shopping_cart',
      moduloId: 'interno_insumos',
      match: navPathStartsWith('/sugestao-compras'),
    },
    {
      type: 'link',
      href: '/compras-insumos',
      label: 'Pedidos',
      icon: 'receipt_long',
      moduloId: 'interno_insumos',
      match: navPathStartsWith('/compras-insumos'),
    },
    {
      type: 'link',
      href: '/mapeamento-insumos',
      label: 'Mapeamento',
      icon: 'link',
      moduloId: 'interno_insumos',
      match: navPathStartsWith('/mapeamento-insumos'),
    },
  ],
};

export const PESSOAS_NAV_GROUP: MainNavGroup = {
  type: 'group',
  id: 'pessoas',
  label: 'Pessoas',
  icon: 'groups',
  match: (pathname) => pathname.startsWith('/pessoas'),
  children: [
    {
      type: 'link',
      href: '/pessoas',
      label: 'Colaboradores',
      icon: 'groups',
      moduloId: 'interno_pessoas',
      match: (pathname) => pathname === '/pessoas',
    },
    {
      type: 'link',
      href: '/pessoas/quadro',
      label: 'Quadro',
      icon: 'groups',
      moduloId: 'interno_pessoas',
      match: (pathname) => pathname.startsWith('/pessoas/quadro'),
    },
    {
      type: 'link',
      href: '/pessoas/presenca',
      label: 'Presença',
      icon: 'badge',
      moduloId: 'interno_pessoas',
      match: (pathname) =>
        pathname.startsWith('/pessoas/presenca') || pathname.startsWith('/pessoas/ponto-vinculos'),
    },
    {
      type: 'link',
      href: '/pessoas/folha',
      label: 'Folha',
      icon: 'payments',
      moduloId: 'interno_pessoas',
      nivelMinimo: 'administrar',
      match: (pathname) => pathname.startsWith('/pessoas/folha'),
    },
    {
      type: 'link',
      href: '/pessoas/cargos',
      label: 'Cargos',
      icon: 'badge',
      moduloId: 'interno_pessoas',
      nivelMinimo: 'administrar',
      match: (pathname) => pathname.startsWith('/pessoas/cargos'),
    },
    {
      type: 'link',
      href: '/pessoas/faltas',
      label: 'Faltas',
      icon: 'event_busy',
      moduloId: 'interno_pessoas',
      match: (pathname) => pathname.startsWith('/pessoas/faltas'),
    },
    {
      type: 'link',
      href: '/pessoas/extras',
      label: 'Extras',
      icon: 'schedule',
      moduloId: 'interno_pessoas',
      match: (pathname) => pathname.startsWith('/pessoas/extras'),
    },
    {
      type: 'link',
      href: '/pessoas/sugestoes',
      label: 'Caixa de sugestões',
      icon: 'lightbulb',
      moduloId: 'interno_pessoas',
      match: (pathname) => pathname.startsWith('/pessoas/sugestoes'),
    },
  ],
};

export const MANUTENCAO_NAV_GROUP: MainNavGroup = {
  type: 'group',
  id: 'manutencao',
  label: 'Manutenção',
  icon: 'handyman',
  match: (pathname) =>
    pathname === '/manutencao' || pathname.startsWith('/manutencao/'),
  children: [
    {
      type: 'link',
      href: '/manutencao',
      label: 'Ordens de Serviço',
      icon: 'handyman',
      moduloId: 'interno_manutencao',
      moduloIds: MODULOS_MANUTENCAO_ENTRADA_NAV,
      match: (pathname) =>
        pathname === '/manutencao' ||
        pathname.startsWith('/manutencao/nova') ||
        pathname.startsWith('/manutencao/ordens'),
    },
    {
      type: 'link',
      href: '/manutencao/maquinas',
      label: 'Máquinas',
      icon: 'precision_manufacturing',
      moduloId: 'interno_manutencao',
      match: navPathStartsWith('/manutencao/maquinas'),
    },
    {
      type: 'link',
      href: '/manutencao/pecas',
      label: 'Peças',
      icon: 'construction',
      moduloId: 'interno_manutencao',
      match: navPathStartsWith('/manutencao/pecas'),
    },
    {
      type: 'link',
      href: '/manutencao/preventiva',
      label: 'Preventiva',
      icon: 'event_repeat',
      moduloId: 'interno_manutencao',
      match: navPathStartsWith('/manutencao/preventiva'),
    },
    {
      type: 'link',
      href: '/manutencao/indicadores',
      label: 'Indicadores',
      icon: 'analytics',
      moduloId: 'interno_manutencao',
      match: navPathStartsWith('/manutencao/indicadores'),
    },
  ],
};
