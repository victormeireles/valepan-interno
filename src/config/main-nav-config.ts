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

/** Links folha de uma lista de filhos, descendo pelos subgrupos. */
export function flattenMainNavLinks(children: MainNavChild[]): MainNavLink[] {
  return children.flatMap((child) =>
    child.type === 'group' ? flattenMainNavLinks(child.children) : [child],
  );
}

/** Mesmo conjunto de `MODULOS_MANUTENCAO_ENTRADA` (domínio); literal evita acoplar config ao domínio. */
const MODULOS_MANUTENCAO_ENTRADA_NAV: InternoModuloId[] = [
  'interno_manutencao',
  'interno_fermentacao',
  'interno_forno',
  'interno_embalagem',
];

const startsWith =
  (prefix: string) =>
  (pathname: string): boolean =>
    pathname.startsWith(prefix);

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
        match: startsWith(realizadoHref),
      },
      {
        type: 'link',
        href: perdasHref,
        label: 'Perdas',
        icon: 'report',
        moduloId,
        nivelMinimo: 'editar',
        match: startsWith(perdasHref),
      },
    ],
  };
}

export const MAIN_NAV_ENTRIES: MainNavEntry[] = [
  {
    type: 'link',
    href: '/',
    label: 'Início',
    icon: 'home',
    match: (pathname) => pathname === '/',
  },
  {
    type: 'group',
    id: 'producao',
    label: 'Produção',
    icon: 'precision_manufacturing',
    match: (pathname) =>
      pathname.startsWith('/realizado/fermentacao') ||
      pathname.startsWith('/realizado/forno') ||
      pathname.startsWith('/realizado/embalagem') ||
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
        href: '/realizado/saidas',
        label: 'Saídas',
        icon: 'local_shipping',
        moduloId: 'interno_saidas',
        match: startsWith('/realizado/saidas'),
      },
      {
        type: 'link',
        href: '/etiquetas',
        label: 'Etiquetas',
        icon: 'label',
        moduloId: 'interno_etiquetas',
        match: startsWith('/etiquetas'),
      },
    ],
  },
  {
    type: 'group',
    id: 'planejamento',
    label: 'Planejamento',
    icon: 'assignment',
    match: (pathname) =>
      pathname.startsWith('/ordens-producao') || pathname.startsWith('/reclamacoes'),
    children: [
      {
        type: 'link',
        href: '/ordens-producao',
        label: 'Ordens',
        icon: 'format_list_numbered',
        moduloId: 'interno_ordens',
        match: startsWith('/ordens-producao'),
      },
      {
        type: 'link',
        href: '/reclamacoes',
        label: 'Reclamações',
        icon: 'report_problem',
        moduloId: 'interno_reclamacoes',
        match: startsWith('/reclamacoes'),
      },
    ],
  },
  {
    type: 'group',
    id: 'paineis',
    label: 'Painéis',
    icon: 'monitor',
    match: (pathname) =>
      pathname.startsWith('/realizado/painel-producao') ||
      pathname.startsWith('/realizado/fluxo-processo') ||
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
        match: startsWith('/realizado/painel-producao'),
      },
      {
        type: 'link',
        href: '/realizado/fluxo-processo',
        label: 'Fluxo',
        icon: 'timeline',
        moduloId: 'interno_painel',
        match: startsWith('/realizado/fluxo-processo'),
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
  },
  {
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
        match: startsWith('/estoque-insumos'),
      },
      {
        type: 'link',
        href: '/consumo-insumos',
        label: 'Consumo',
        icon: 'query_stats',
        moduloId: 'interno_insumos',
        match: startsWith('/consumo-insumos'),
      },
      {
        type: 'link',
        href: '/sugestao-compras',
        label: 'Sugestão de compra',
        icon: 'shopping_cart',
        moduloId: 'interno_insumos',
        match: startsWith('/sugestao-compras'),
      },
      {
        type: 'link',
        href: '/compras-insumos',
        label: 'Pedidos',
        icon: 'receipt_long',
        moduloId: 'interno_insumos',
        match: startsWith('/compras-insumos'),
      },
      {
        type: 'link',
        href: '/mapeamento-insumos',
        label: 'Mapeamento',
        icon: 'link',
        moduloId: 'interno_insumos',
        match: startsWith('/mapeamento-insumos'),
      },
    ],
  },
  {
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
      label: 'Sugestões',
      icon: 'lightbulb',
      moduloId: 'interno_pessoas',
      match: (pathname) => pathname.startsWith('/pessoas/sugestoes'),
    },
    {
      type: 'link',
      href: '/pessoas/painel',
      label: 'Visão geral',
      icon: 'dashboard',
      moduloId: 'interno_pessoas',
      match: (pathname) => pathname.startsWith('/pessoas/painel'),
    },
  ],
},
  {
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
        match: startsWith('/manutencao/maquinas'),
      },
      {
        type: 'link',
        href: '/manutencao/pecas',
        label: 'Peças',
        icon: 'construction',
        moduloId: 'interno_manutencao',
        match: startsWith('/manutencao/pecas'),
      },
      {
        type: 'link',
        href: '/manutencao/preventiva',
        label: 'Preventiva',
        icon: 'event_repeat',
        moduloId: 'interno_manutencao',
        match: startsWith('/manutencao/preventiva'),
      },
      {
        type: 'link',
        href: '/manutencao/indicadores',
        label: 'Indicadores',
        icon: 'analytics',
        moduloId: 'interno_manutencao',
        match: startsWith('/manutencao/indicadores'),
      },
    ],
  },
  {
    type: 'link',
    href: '/config',
    label: 'Configurações',
    icon: 'settings',
    moduloId: 'interno_config',
    match: (pathname) => pathname === '/config' || pathname.startsWith('/config/'),
  },
];
