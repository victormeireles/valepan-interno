import type { InternoModuloId, NivelModulo } from '@/lib/auth/interno-modulos-catalog';
import { MODULOS_ASSADEIRAS_LOCALIZACAO } from '@/lib/auth/modulos-assadeiras-localizacao';

/** Mesmo conjunto de `MODULOS_MANUTENCAO_ENTRADA` (domínio); literal evita acoplar config ao domínio. */
const MODULOS_MANUTENCAO_ENTRADA_HUB: InternoModuloId[] = [
  'interno_manutencao',
  'interno_fermentacao',
  'interno_forno',
  'interno_embalagem',
];

export interface HubNavItem {
  href: string;
  perdasHref?: string;
  title: string;
  description: string;
  icon: string;
  moduloId: InternoModuloId;
  /** Se presente, vale o OR. Senão usa `moduloId`. */
  moduloIds?: InternoModuloId[];
  /** Padrão: ler. Folha exige administrar. */
  nivelMinimo?: NivelModulo;
}

export interface HubNavSection {
  id: string;
  title: string;
  items: HubNavItem[];
}

export const HUB_PRODUCAO_ITEMS: HubNavItem[] = [
  {
    href: '/realizado/fermentacao',
    perdasHref: '/perdas/fermentacao',
    title: 'Fermentação',
    description: 'Registro de produção da fermentação',
    icon: 'bakery_dining',
    moduloId: 'interno_fermentacao',
  },
  {
    href: '/realizado/forno',
    perdasHref: '/perdas/forno',
    title: 'Forno',
    description: 'Registro de produção do forno',
    icon: 'local_fire_department',
    moduloId: 'interno_forno',
  },
  {
    href: '/realizado/embalagem',
    perdasHref: '/perdas/embalagem',
    title: 'Embalagem',
    description: 'Registro de produção da embalagem',
    icon: 'inventory_2',
    moduloId: 'interno_embalagem',
  },
  {
    href: '/realizado/assadeiras',
    title: 'Assadeiras',
    description: 'Onde estão as assadeiras, por tipo',
    icon: 'grid_on',
    moduloId: 'interno_fermentacao',
    moduloIds: MODULOS_ASSADEIRAS_LOCALIZACAO,
  },
  {
    href: '/realizado/saidas',
    title: 'Saídas',
    description: 'Controle de saídas com meta e foto',
    icon: 'local_shipping',
    moduloId: 'interno_saidas',
  },
  {
    href: '/etiquetas',
    title: 'Etiquetas',
    description: 'Fila de etiquetas e reimpressão',
    icon: 'label',
    moduloId: 'interno_etiquetas',
  },
];

export const HUB_PLANEJAMENTO_ITEMS: HubNavItem[] = [
  {
    href: '/ordens-producao',
    title: 'Ordens',
    description: 'Fila e planejamento do dia',
    icon: 'list_alt',
    moduloId: 'interno_ordens',
  },
  {
    href: '/reclamacoes',
    title: 'Reclamações',
    description: 'Problemas reportados pelos clientes',
    icon: 'report_problem',
    moduloId: 'interno_reclamacoes',
  },
  {
    href: '/controle-lotes',
    title: 'Lotes',
    description: 'Fila de pacotes em observação',
    icon: 'inventory_2',
    moduloId: 'interno_controle_mofo',
  },
];

export const HUB_PAINEIS_ITEMS: HubNavItem[] = [
  {
    href: '/realizado/painel-producao',
    title: 'Produção',
    description: 'Visão unificada de fermentação, forno e embalagem',
    icon: 'monitor',
    moduloId: 'interno_painel',
  },
  {
    href: '/realizado/fluxo-processo',
    title: 'Fluxo',
    description: 'Hora a hora por etapa e por assadeira',
    icon: 'timeline',
    moduloId: 'interno_painel',
  },
  {
    href: '/painel/evolucao-producao',
    title: 'Evolução',
    description: 'Volume do período e rendimento por origem',
    icon: 'insights',
    moduloId: 'interno_painel',
  },
  {
    href: '/painel/fermentacao',
    title: 'Quadro fermentação',
    description: 'Monitor da fermentação na TV',
    icon: 'bakery_dining',
    moduloId: 'interno_fermentacao',
    moduloIds: ['interno_fermentacao', 'interno_painel'],
  },
  {
    href: '/painel/forno',
    title: 'Quadro forno',
    description: 'Monitor do forno na TV',
    icon: 'local_fire_department',
    moduloId: 'interno_forno',
    moduloIds: ['interno_forno', 'interno_painel'],
  },
  {
    href: '/painel/embalagem',
    title: 'Quadro embalagem',
    description: 'Monitor da embalagem na TV',
    icon: 'inventory_2',
    moduloId: 'interno_embalagem',
    moduloIds: ['interno_embalagem', 'interno_painel'],
  },
  {
    href: '/painel/dashboard-estoque',
    title: 'Estoque',
    description: 'Dashboards em TV e monitor',
    icon: 'inventory',
    moduloId: 'interno_estoque',
  },
];

export const HUB_INSUMOS_ITEMS: HubNavItem[] = [
  {
    href: '/estoque-insumos',
    title: 'Saldos',
    description: 'Saldos, histórico e ajustes manuais',
    icon: 'grain',
    moduloId: 'interno_insumos',
  },
  {
    href: '/consumo-insumos',
    title: 'Consumo',
    description: 'Tabela semanal de saídas do estoque de insumos',
    icon: 'query_stats',
    moduloId: 'interno_insumos',
  },
  {
    href: '/sugestao-compras',
    title: 'Sugestão de compra',
    description: 'Sugestão de pedido a partir do consumo e do saldo',
    icon: 'shopping_cart',
    moduloId: 'interno_insumos',
  },
  {
    href: '/compras-insumos',
    title: 'Pedidos',
    description: 'Pedidos a chegar, atrasados e histórico',
    icon: 'receipt_long',
    moduloId: 'interno_insumos',
  },
  {
    href: '/mapeamento-insumos',
    title: 'Mapeamento',
    description: 'Vínculos Omie, pendências de NF e sugestões com IA',
    icon: 'link',
    moduloId: 'interno_insumos',
  },
];

export const HUB_PESSOAS_ITEMS: HubNavItem[] = [
  {
    href: '/pessoas',
    title: 'Colaboradores',
    description: 'Cadastro, setor e horário',
    icon: 'groups',
    moduloId: 'interno_pessoas',
  },
  {
    href: '/pessoas/quadro',
    title: 'Quadro',
    description: 'Vagas por setor e turno',
    icon: 'groups',
    moduloId: 'interno_pessoas',
  },
  {
    href: '/pessoas/presenca',
    title: 'Presença',
    description: 'Quem está no setor agora',
    icon: 'badge',
    moduloId: 'interno_pessoas',
  },
  {
    href: '/pessoas/folha',
    title: 'Folha',
    description: 'Pacote vigente por setor',
    icon: 'payments',
    moduloId: 'interno_pessoas',
    nivelMinimo: 'administrar',
  },
  {
    href: '/pessoas/cargos',
    title: 'Cargos',
    description: 'Nome e faixa salarial de cada cargo',
    icon: 'badge',
    moduloId: 'interno_pessoas',
    nivelMinimo: 'administrar',
  },
  {
    href: '/pessoas/faltas',
    title: 'Faltas',
    description: 'Lançamento e classificação',
    icon: 'event_busy',
    moduloId: 'interno_pessoas',
  },
  {
    href: '/pessoas/extras',
    title: 'Extras',
    description: 'Serviços e pagamento integral',
    icon: 'schedule',
    moduloId: 'interno_pessoas',
  },
  {
    href: '/pessoas/sugestoes',
    title: 'Caixa de sugestões',
    description: 'Melhorias enviadas pelo QR',
    icon: 'lightbulb',
    moduloId: 'interno_pessoas',
  },
];

export const HUB_MANUTENCAO_ITEMS: HubNavItem[] = [
  {
    href: '/manutencao',
    title: 'Ordens de Serviço',
    description: 'Fila, detalhe e nova corretiva',
    icon: 'handyman',
    moduloId: 'interno_manutencao',
    moduloIds: MODULOS_MANUTENCAO_ENTRADA_HUB,
  },
  {
    href: '/manutencao/maquinas',
    title: 'Máquinas',
    description: 'Cadastro por setor',
    icon: 'precision_manufacturing',
    moduloId: 'interno_manutencao',
  },
  {
    href: '/manutencao/pecas',
    title: 'Peças',
    description: 'Saldo e movimentos',
    icon: 'construction',
    moduloId: 'interno_manutencao',
  },
  {
    href: '/manutencao/preventiva',
    title: 'Preventiva',
    description: 'Planos e próxima data',
    icon: 'event_repeat',
    moduloId: 'interno_manutencao',
  },
  {
    href: '/manutencao/indicadores',
    title: 'Indicadores',
    description: 'Horas e real no período',
    icon: 'analytics',
    moduloId: 'interno_manutencao',
  },
];

export const HUB_SECTIONS: HubNavSection[] = [
  { id: 'producao', title: 'Produção', items: HUB_PRODUCAO_ITEMS },
  { id: 'planejamento', title: 'Planejamento', items: HUB_PLANEJAMENTO_ITEMS },
  { id: 'paineis', title: 'Painéis', items: HUB_PAINEIS_ITEMS },
  { id: 'insumos', title: 'Insumos', items: HUB_INSUMOS_ITEMS },
  { id: 'pessoas', title: 'Pessoas', items: HUB_PESSOAS_ITEMS },
  { id: 'manutencao', title: 'Manutenção', items: HUB_MANUTENCAO_ITEMS },
];
