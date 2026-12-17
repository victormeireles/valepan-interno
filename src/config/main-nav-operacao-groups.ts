import type { InternoModuloId } from '@/lib/auth/interno-modulos-catalog';
import { MODULOS_ASSADEIRAS_LOCALIZACAO } from '@/lib/auth/modulos-assadeiras-localizacao';
import { navPathStartsWith, type MainNavGroup } from './main-nav-types';

/** Subgrupo de uma etapa com os links Produção (realizado) e Perdas. */
function etapaNav(
  id: string,
  label: string,
  icon: string,
  moduloId: InternoModuloId,
  realizadoHref: string,
  perdasHref: string,
): MainNavGroup {
  return {
    type: 'group',
    id,
    label,
    icon,
    match: (pathname) =>
      pathname.startsWith(realizadoHref) || pathname.startsWith(perdasHref),
    children: [
      {
        type: 'link',
        href: realizadoHref,
        label: 'Produção',
        icon: 'precision_manufacturing',
        moduloId,
        nivelMinimo: 'editar',
        match: navPathStartsWith(realizadoHref),
      },
      {
        type: 'link',
        href: perdasHref,
        label: 'Perdas',
        icon: 'report',
        moduloId,
        nivelMinimo: 'editar',
        match: navPathStartsWith(perdasHref),
      },
    ],
  };
}

export const PRODUCAO_NAV_GROUP: MainNavGroup = {
  type: 'group',
  id: 'producao',
  label: 'Produção',
  icon: 'precision_manufacturing',
  match: (pathname) =>
    pathname.startsWith('/realizado/fermentacao') ||
    pathname.startsWith('/realizado/forno') ||
    pathname.startsWith('/realizado/embalagem') ||
    pathname.startsWith('/realizado/assadeiras') ||
    pathname.startsWith('/perdas/') ||
    pathname.startsWith('/realizado/saidas') ||
    pathname.startsWith('/etiquetas'),
  children: [
    etapaNav(
      'fermentacao',
      'Fermentação',
      'bakery_dining',
      'interno_fermentacao',
      '/realizado/fermentacao',
      '/perdas/fermentacao',
    ),
    etapaNav(
      'forno',
      'Forno',
      'local_fire_department',
      'interno_forno',
      '/realizado/forno',
      '/perdas/forno',
    ),
    etapaNav(
      'embalagem',
      'Embalagem',
      'inventory_2',
      'interno_embalagem',
      '/realizado/embalagem',
      '/perdas/embalagem',
    ),
    {
      type: 'link',
      href: '/realizado/assadeiras',
      label: 'Assadeiras',
      icon: 'grid_on',
      moduloIds: MODULOS_ASSADEIRAS_LOCALIZACAO,
      match: navPathStartsWith('/realizado/assadeiras'),
    },
    {
      type: 'link',
      href: '/realizado/saidas',
      label: 'Saídas',
      icon: 'local_shipping',
      moduloId: 'interno_saidas',
      match: navPathStartsWith('/realizado/saidas'),
    },
    {
      type: 'link',
      href: '/etiquetas',
      label: 'Etiquetas',
      icon: 'label',
      moduloId: 'interno_etiquetas',
      match: navPathStartsWith('/etiquetas'),
    },
  ],
};

export const PLANEJAMENTO_NAV_GROUP: MainNavGroup = {
  type: 'group',
  id: 'planejamento',
  label: 'Planejamento',
  icon: 'assignment',
  match: (pathname) =>
    pathname.startsWith('/ordens-producao') ||
    pathname.startsWith('/reclamacoes') ||
    pathname.startsWith('/controle-lotes') ||
    pathname.startsWith('/controle-mofo'),
  children: [
    {
      type: 'link',
      href: '/ordens-producao',
      label: 'Ordens',
      icon: 'format_list_numbered',
      moduloId: 'interno_ordens',
      match: navPathStartsWith('/ordens-producao'),
    },
    {
      type: 'link',
      href: '/reclamacoes',
      label: 'Reclamações',
      icon: 'report_problem',
      moduloId: 'interno_reclamacoes',
      match: navPathStartsWith('/reclamacoes'),
    },
    {
      type: 'link',
      href: '/controle-lotes',
      label: 'Lotes',
      icon: 'inventory_2',
      moduloId: 'interno_controle_mofo',
      match: navPathStartsWith('/controle-lotes'),
    },
  ],
};

export const PAINEIS_NAV_GROUP: MainNavGroup = {
  type: 'group',
  id: 'paineis',
  label: 'Painéis',
  icon: 'monitor',
  match: (pathname) =>
    pathname.startsWith('/realizado/painel-producao') ||
    pathname.startsWith('/realizado/fluxo-processo') ||
    pathname.startsWith('/painel/evolucao-producao') ||
    pathname.startsWith('/painel/fermentacao') ||
    pathname.startsWith('/painel/forno') ||
    pathname.startsWith('/painel/embalagem') ||
    pathname.startsWith('/painel/dashboard-estoque') ||
    pathname.startsWith('/estoque/'),
  children: [
    {
      type: 'link',
      href: '/realizado/painel-producao',
      label: 'Produção',
      icon: 'monitor',
      moduloId: 'interno_painel',
      match: navPathStartsWith('/realizado/painel-producao'),
    },
    {
      type: 'link',
      href: '/realizado/fluxo-processo',
      label: 'Fluxo',
      icon: 'timeline',
      moduloId: 'interno_painel',
      match: navPathStartsWith('/realizado/fluxo-processo'),
    },
    {
      type: 'link',
      href: '/painel/evolucao-producao',
      label: 'Evolução',
      icon: 'insights',
      moduloId: 'interno_painel',
      match: navPathStartsWith('/painel/evolucao-producao'),
    },
    {
      type: 'link',
      href: '/painel/fermentacao',
      label: 'Quadro fermentação',
      icon: 'bakery_dining',
      moduloId: 'interno_fermentacao',
      moduloIds: ['interno_fermentacao', 'interno_painel'],
      match: (pathname) => pathname.startsWith('/painel/fermentacao'),
    },
    {
      type: 'link',
      href: '/painel/forno',
      label: 'Quadro forno',
      icon: 'local_fire_department',
      moduloId: 'interno_forno',
      moduloIds: ['interno_forno', 'interno_painel'],
      match: (pathname) => pathname.startsWith('/painel/forno'),
    },
    {
      type: 'link',
      href: '/painel/embalagem',
      label: 'Quadro embalagem',
      icon: 'inventory_2',
      moduloId: 'interno_embalagem',
      moduloIds: ['interno_embalagem', 'interno_painel'],
      match: (pathname) => pathname.startsWith('/painel/embalagem'),
    },
    {
      type: 'link',
      href: '/painel/dashboard-estoque',
      label: 'Estoque',
      icon: 'dashboard',
      moduloId: 'interno_estoque',
      match: (pathname) =>
        pathname.startsWith('/painel/dashboard-estoque') ||
        pathname.startsWith('/estoque/'),
    },
  ],
};
