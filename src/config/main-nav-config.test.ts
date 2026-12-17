import { describe, expect, it } from 'vitest';
import {
  MAIN_NAV_ENTRIES,
  type MainNavChild,
  type MainNavGroup,
  type MainNavLink,
} from '@/config/main-nav-config';

function groupById(id: string): MainNavGroup {
  const entry = MAIN_NAV_ENTRIES.find(
    (item) => item.type === 'group' && item.id === id,
  );
  if (!entry || entry.type !== 'group') {
    throw new Error(`Grupo de navegação não encontrado: ${id}`);
  }
  return entry;
}

function childHrefs(child: MainNavChild): string[] {
  if (child.type === 'group') {
    return child.children.flatMap((nested) => childHrefs(nested));
  }
  return [child.href];
}

function groupHrefs(id: string): string[] {
  return groupById(id).children.flatMap((child) => childHrefs(child));
}

function linkChildren(group: MainNavGroup): MainNavLink[] {
  return group.children.filter(
    (child): child is MainNavLink => child.type === 'link',
  );
}

function nestedGroup(parent: MainNavGroup, id: string): MainNavGroup {
  const found = parent.children.find(
    (child) => child.type === 'group' && child.id === id,
  );
  if (!found || found.type !== 'group') {
    throw new Error(`Subgrupo não encontrado: ${id}`);
  }
  return found;
}

describe('MAIN_NAV_ENTRIES', () => {
  it('ordena a barra por jornada', () => {
    expect(
      MAIN_NAV_ENTRIES.map((entry) =>
        entry.type === 'link' ? entry.href : entry.id,
      ),
    ).toEqual([
      '/',
      'producao',
      'planejamento',
      'paineis',
      'insumos',
      'pessoas',
      'manutencao',
      '/config',
    ]);
  });

  it('abre manutenção antes de configurações, com peças na barra', () => {
    const manutencao = groupById('manutencao');

    expect(manutencao.label).toBe('Manutenção');
    expect(linkChildren(manutencao).map((child) => child.href)).toEqual([
      '/manutencao',
      '/manutencao/maquinas',
      '/manutencao/pecas',
      '/manutencao/preventiva',
      '/manutencao/indicadores',
    ]);
    expect(linkChildren(manutencao).map((child) => child.label)).toEqual([
      'Ordens de Serviço',
      'Máquinas',
      'Peças',
      'Preventiva',
      'Indicadores',
    ]);
    expect(linkChildren(manutencao)[0]).toMatchObject({
      moduloId: 'interno_manutencao',
      moduloIds: [
        'interno_manutencao',
        'interno_fermentacao',
        'interno_forno',
        'interno_embalagem',
      ],
      icon: 'handyman',
    });
    expect(linkChildren(manutencao)[1]?.moduloId).toBe('interno_manutencao');
    expect(linkChildren(manutencao)[2]).toMatchObject({
      href: '/manutencao/pecas',
      label: 'Peças',
      icon: 'construction',
      moduloId: 'interno_manutencao',
    });
    expect(linkChildren(manutencao)[3]).toMatchObject({
      href: '/manutencao/preventiva',
      label: 'Preventiva',
      icon: 'event_repeat',
      moduloId: 'interno_manutencao',
    });
    expect(linkChildren(manutencao)[4]).toMatchObject({
      href: '/manutencao/indicadores',
      label: 'Indicadores',
      icon: 'analytics',
      moduloId: 'interno_manutencao',
    });
    expect(linkChildren(manutencao)).toHaveLength(5);
  });

  it('marca ordens de serviço em listagem, nova e detalhe', () => {
    const manutencao = groupById('manutencao');
    const ordens = linkChildren(manutencao).find((child) => child.href === '/manutencao');
    const maquinas = linkChildren(manutencao).find(
      (child) => child.href === '/manutencao/maquinas',
    );
    const pecas = linkChildren(manutencao).find((child) => child.href === '/manutencao/pecas');
    const preventiva = linkChildren(manutencao).find(
      (child) => child.href === '/manutencao/preventiva',
    );
    const indicadores = linkChildren(manutencao).find(
      (child) => child.href === '/manutencao/indicadores',
    );
    expect(manutencao.match('/manutencao')).toBe(true);
    expect(manutencao.match('/manutencao/maquinas')).toBe(true);
    expect(manutencao.match('/manutencao/pecas')).toBe(true);
    expect(manutencao.match('/manutencao/nova')).toBe(true);
    expect(manutencao.match('/manutencao/ordens')).toBe(true);
    expect(manutencao.match('/manutencao/preventiva')).toBe(true);
    expect(manutencao.match('/manutencao/indicadores')).toBe(true);
    expect(ordens?.match('/manutencao')).toBe(true);
    expect(ordens?.match('/manutencao/nova')).toBe(true);
    expect(ordens?.match('/manutencao/ordens')).toBe(true);
    expect(ordens?.match('/manutencao/ordens/12')).toBe(true);
    expect(ordens?.match('/manutencao/maquinas')).toBe(false);
    expect(ordens?.match('/manutencao/pecas')).toBe(false);
    expect(ordens?.match('/manutencao/preventiva')).toBe(false);
    expect(ordens?.match('/manutencao/indicadores')).toBe(false);
    expect(maquinas?.match('/manutencao/maquinas')).toBe(true);
    expect(pecas?.match('/manutencao/pecas')).toBe(true);
    expect(pecas?.match('/manutencao/pecas/entrada')).toBe(true);
    expect(preventiva?.match('/manutencao/preventiva')).toBe(true);
    expect(preventiva?.match('/manutencao')).toBe(false);
    expect(indicadores?.match('/manutencao/indicadores')).toBe(true);
    expect(indicadores?.match('/manutencao')).toBe(false);
    expect(pecas?.match('/manutencao')).toBe(false);
    expect(pecas?.match('/manutencao/maquinas')).toBe(false);
  });

  it('expõe colaboradores em pessoas com módulo interno_pessoas', () => {
    expect(groupHrefs('pessoas')).toEqual([
      '/pessoas',
      '/pessoas/quadro',
      '/pessoas/presenca',
      '/pessoas/folha',
      '/pessoas/cargos',
      '/pessoas/faltas',
      '/pessoas/extras',
      '/pessoas/sugestoes',
    ]);
    expect(linkChildren(groupById('pessoas'))[0]?.moduloId).toBe('interno_pessoas');
  });

  it('abre fermentação, forno e embalagem em produção e perdas', () => {
    const producao = groupById('producao');
    expect(
      producao.children.map((child) =>
        child.type === 'group' ? child.id : child.href,
      ),
    ).toEqual([
      'fermentacao',
      'forno',
      'embalagem',
      '/realizado/assadeiras',
      '/realizado/saidas',
      '/etiquetas',
    ]);

    const etapas = [
      ['fermentacao', 'Fermentação', 'bakery_dining', 'interno_fermentacao'],
      ['forno', 'Forno', 'local_fire_department', 'interno_forno'],
      ['embalagem', 'Embalagem', 'inventory_2', 'interno_embalagem'],
    ] as const;

    for (const [id, label, icon, moduloId] of etapas) {
      const etapa = nestedGroup(producao, id);
      expect(etapa).toMatchObject({ label, icon });
      expect(etapa.children).toHaveLength(2);
      expect(etapa.children[0]).toMatchObject({
        type: 'link',
        href: `/realizado/${id}`,
        label: 'Produção',
        icon: 'precision_manufacturing',
        moduloId,
        nivelMinimo: 'editar',
      });
      expect(etapa.children[1]).toMatchObject({
        type: 'link',
        href: `/perdas/${id}`,
        label: 'Perdas',
        icon: 'report',
        moduloId,
        nivelMinimo: 'editar',
      });
    }

    expect(groupHrefs('producao')).toEqual([
      '/realizado/fermentacao',
      '/perdas/fermentacao',
      '/realizado/forno',
      '/perdas/forno',
      '/realizado/embalagem',
      '/perdas/embalagem',
      '/realizado/assadeiras',
      '/realizado/saidas',
      '/etiquetas',
    ]);
  });

  it('marca o subgrupo da etapa em produção e perdas', () => {
    const fermentacao = nestedGroup(groupById('producao'), 'fermentacao');
    expect(fermentacao.match('/realizado/fermentacao')).toBe(true);
    expect(fermentacao.match('/perdas/fermentacao')).toBe(true);
    expect(fermentacao.match('/realizado/forno')).toBe(false);
  });

  it('separa planejamento, painéis e insumos', () => {
    expect(groupHrefs('planejamento')).toEqual([
      '/ordens-producao',
      '/reclamacoes',
      '/controle-lotes',
    ]);
    expect(linkChildren(groupById('planejamento'))[2]).toMatchObject({
      href: '/controle-lotes',
      label: 'Lotes',
      icon: 'inventory_2',
      moduloId: 'interno_controle_mofo',
    });
    expect(groupHrefs('paineis')).toEqual([
      '/realizado/painel-producao',
      '/realizado/fluxo-processo',
      '/painel/evolucao-producao',
      '/painel/fermentacao',
      '/painel/forno',
      '/painel/embalagem',
      '/painel/dashboard-estoque',
    ]);
    expect(groupHrefs('insumos')).toEqual([
      '/estoque-insumos',
      '/consumo-insumos',
      '/sugestao-compras',
      '/compras-insumos',
      '/mapeamento-insumos',
    ]);
  });

  it('não marca painel de produção como item de Produção', () => {
    const producao = groupById('producao');
    expect(producao.match('/realizado/fermentacao')).toBe(true);
    expect(producao.match('/perdas/fermentacao')).toBe(true);
    expect(producao.match('/realizado/assadeiras')).toBe(true);
    expect(producao.match('/realizado/saidas')).toBe(true);
    expect(producao.match('/realizado/painel-producao')).toBe(false);
    expect(producao.match('/realizado/fluxo-processo')).toBe(false);
    expect(producao.match('/etiquetas')).toBe(true);
  });
});
