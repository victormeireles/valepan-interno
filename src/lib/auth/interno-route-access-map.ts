import { INTERNO_API_ROUTE_RULES } from './interno-api-route-rules';
import type { InternoModuloId, NivelModulo } from './interno-modulos-catalog';
import { MANUTENCAO_ROUTE_RULES } from './manutencao-route-rules';
import { MODULOS_ASSADEIRAS_LOCALIZACAO } from './modulos-assadeiras-localizacao';

export type InternoRouteRequirement =
  | { kind: 'modulo'; modulo: InternoModuloId; minimo: NivelModulo }
  | { kind: 'anyModulo'; modulos: InternoModuloId[]; minimo: NivelModulo }
  | { kind: 'app' }
  | { kind: 'public' };

type ModuloRequirement = Extract<
  InternoRouteRequirement,
  { kind: 'modulo' }
>;

type AnyModuloRequirement = Extract<
  InternoRouteRequirement,
  { kind: 'anyModulo' }
>;

type RouteRule =
  | { match: 'prefix'; prefix: string; requirement: InternoRouteRequirement }
  | { match: 'exact'; path: string; requirement: InternoRouteRequirement };

function modulo(
  moduloId: InternoModuloId,
  minimo: NivelModulo,
): ModuloRequirement {
  return { kind: 'modulo', modulo: moduloId, minimo };
}

function anyModulo(
  modulos: InternoModuloId[],
  minimo: NivelModulo,
): AnyModuloRequirement {
  return { kind: 'anyModulo', modulos, minimo };
}

/**
 * Ordem: mais específico primeiro. APIs públicas e de módulo vêm antes do
 * fallback `{ kind: 'app' }` implícito no fim de `resolve`.
 */
const ROUTE_RULES: RouteRule[] = [
  // —— Público (máquina / auth / páginas de entrada) ——
  {
    match: 'exact',
    path: '/login/definir-senha',
    requirement: { kind: 'app' },
  },
  {
    match: 'prefix',
    prefix: '/completar-email',
    requirement: { kind: 'app' },
  },
  { match: 'prefix', prefix: '/api/auth', requirement: { kind: 'public' } },
  { match: 'prefix', prefix: '/api/public', requirement: { kind: 'public' } },
  { match: 'prefix', prefix: '/api/cron', requirement: { kind: 'public' } },
  { match: 'prefix', prefix: '/api/webhooks', requirement: { kind: 'public' } },
  { match: 'prefix', prefix: '/api/health', requirement: { kind: 'public' } },
  { match: 'prefix', prefix: '/login', requirement: { kind: 'public' } },
  { match: 'exact', path: '/sugestoes', requirement: { kind: 'public' } },

  ...INTERNO_API_ROUTE_RULES,

  // —— Páginas UI ——
  {
    match: 'prefix',
    prefix: '/painel/fermentacao',
    requirement: anyModulo(['interno_fermentacao', 'interno_painel'], 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/painel/forno',
    requirement: anyModulo(['interno_forno', 'interno_painel'], 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/painel/embalagem',
    requirement: anyModulo(['interno_embalagem', 'interno_painel'], 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/realizado/fermentacao',
    requirement: modulo('interno_fermentacao', 'editar'),
  },
  {
    match: 'prefix',
    prefix: '/perdas/fermentacao',
    requirement: modulo('interno_fermentacao', 'editar'),
  },
  {
    match: 'prefix',
    prefix: '/realizado/forno',
    requirement: modulo('interno_forno', 'editar'),
  },
  {
    match: 'prefix',
    prefix: '/perdas/forno',
    requirement: modulo('interno_forno', 'editar'),
  },
  {
    match: 'prefix',
    prefix: '/realizado/embalagem',
    requirement: modulo('interno_embalagem', 'editar'),
  },
  {
    match: 'prefix',
    prefix: '/perdas/embalagem',
    requirement: modulo('interno_embalagem', 'editar'),
  },
  {
    match: 'prefix',
    prefix: '/realizado/assadeiras',
    requirement: anyModulo(MODULOS_ASSADEIRAS_LOCALIZACAO, 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/realizado/saidas',
    requirement: modulo('interno_saidas', 'editar'),
  },
  {
    match: 'prefix',
    prefix: '/realizado/painel-producao',
    requirement: modulo('interno_painel', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/realizado/fluxo-processo',
    requirement: modulo('interno_painel', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/painel/evolucao-producao',
    requirement: modulo('interno_painel', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/ordens-producao',
    requirement: modulo('interno_ordens', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/etiquetas',
    requirement: modulo('interno_etiquetas', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/estoque-insumos',
    requirement: modulo('interno_insumos', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/mapeamento-insumos',
    requirement: modulo('interno_insumos', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/consumo-insumos',
    requirement: modulo('interno_insumos', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/sugestao-compras',
    requirement: modulo('interno_insumos', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/compras-insumos',
    requirement: modulo('interno_insumos', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/painel/dashboard-estoque',
    requirement: modulo('interno_estoque', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/estoque/auditoria',
    requirement: modulo('interno_estoque', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/reclamacoes',
    requirement: modulo('interno_reclamacoes', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/controle-lotes',
    requirement: modulo('interno_controle_mofo', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/controle-mofo',
    requirement: modulo('interno_controle_mofo', 'ler'),
  },
  {
    match: 'prefix',
    prefix: '/pessoas/cargos',
    requirement: modulo('interno_pessoas', 'administrar'),
  },
  {
    match: 'prefix',
    prefix: '/pessoas',
    requirement: modulo('interno_pessoas', 'ler'),
  },
  ...MANUTENCAO_ROUTE_RULES,
  {
    match: 'prefix',
    prefix: '/config',
    requirement: modulo('interno_config', 'administrar'),
  },
  { match: 'exact', path: '/', requirement: { kind: 'app' } },
];

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export class InternoRouteAccessMap {
  resolve(pathname: string): InternoRouteRequirement {
    const normalized = normalizePathname(pathname);

    for (const rule of ROUTE_RULES) {
      if (rule.match === 'exact' && normalized === rule.path) {
        return rule.requirement;
      }

      if (rule.match === 'prefix' && matchesPrefix(normalized, rule.prefix)) {
        return rule.requirement;
      }
    }

    return { kind: 'app' };
  }
}
