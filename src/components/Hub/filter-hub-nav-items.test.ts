import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  InternoAccessManager,
  type UsuarioAuthzSnapshot,
} from '@/lib/auth/interno-access-manager';
import { HubNavCard } from '@/components/Hub/HubNavCard';
import {
  HUB_INSUMOS_ITEMS,
  HUB_PAINEIS_ITEMS,
  HUB_PESSOAS_ITEMS,
  HUB_PLANEJAMENTO_ITEMS,
  HUB_PRODUCAO_ITEMS,
  HUB_SECTIONS,
  type HubNavItem,
} from '@/components/Hub/hub-nav-config';
import { filterHubNavItems } from '@/components/Hub/filter-hub-nav-items';

describe('HUB_SECTIONS', () => {
  it('espelha a barra: produção, planejamento, painéis, insumos', () => {
    expect(HUB_SECTIONS.map((section) => section.id)).toEqual([
      'producao',
      'planejamento',
      'paineis',
      'insumos',
      'pessoas',
      'manutencao',
    ]);
  });

  it('abre manutenção com fila, nova ordem, máquinas, peças, preventiva e indicadores', () => {
    const modulosEntrada = [
      'interno_manutencao',
      'interno_fermentacao',
      'interno_forno',
      'interno_embalagem',
    ];
    const secao = HUB_SECTIONS.find((section) => section.id === 'manutencao');
    expect(secao?.title).toBe('Manutenção');
    expect(secao?.items).toEqual([
      {
        href: '/manutencao',
        title: 'Ordens de Serviço',
        description: 'Fila, detalhe e nova corretiva',
        icon: 'handyman',
        moduloId: 'interno_manutencao',
        moduloIds: modulosEntrada,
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
    ]);
  });

  it('coloca etiquetas em produção e sugestão de compra em insumos', () => {
    expect(HUB_PRODUCAO_ITEMS.map((item) => item.href)).toEqual([
      '/realizado/fermentacao',
      '/realizado/forno',
      '/realizado/embalagem',
      '/realizado/assadeiras',
      '/realizado/saidas',
      '/etiquetas',
    ]);
    expect(
      HUB_PRODUCAO_ITEMS.find((item) => item.href === '/realizado/fermentacao')
        ?.perdasHref,
    ).toBe('/perdas/fermentacao');
    expect(
      HUB_PRODUCAO_ITEMS.find((item) => item.href === '/realizado/forno')?.perdasHref,
    ).toBe('/perdas/forno');
    expect(
      HUB_PRODUCAO_ITEMS.find((item) => item.href === '/realizado/embalagem')
        ?.perdasHref,
    ).toBe('/perdas/embalagem');
    expect(
      HUB_PRODUCAO_ITEMS.find((item) => item.href === '/realizado/saidas')?.perdasHref,
    ).toBeUndefined();
    expect(
      HUB_PRODUCAO_ITEMS.find((item) => item.href === '/etiquetas')?.perdasHref,
    ).toBeUndefined();
    expect(HUB_PLANEJAMENTO_ITEMS.map((item) => item.href)).toEqual([
      '/ordens-producao',
      '/reclamacoes',
      '/controle-lotes',
    ]);
    expect(HUB_PLANEJAMENTO_ITEMS[2]).toMatchObject({
      href: '/controle-lotes',
      title: 'Lotes',
      icon: 'inventory_2',
      moduloId: 'interno_controle_mofo',
    });
    expect(HUB_PAINEIS_ITEMS.map((item) => item.href)).toEqual([
      '/realizado/painel-producao',
      '/realizado/fluxo-processo',
      '/painel/evolucao-producao',
      '/painel/fermentacao',
      '/painel/forno',
      '/painel/embalagem',
      '/painel/dashboard-estoque',
    ]);
    expect(HUB_INSUMOS_ITEMS.map((item) => item.href)).toEqual([
      '/estoque-insumos',
      '/consumo-insumos',
      '/sugestao-compras',
      '/compras-insumos',
      '/mapeamento-insumos',
    ]);
  });
});

describe('filterHubNavItems', () => {
  const manager = new InternoAccessManager();

  it('owner vê todos os cards', () => {
    const snap = {
      isSystemOwner: true,
      identidades: ['interno'],
      modulosEfetivos: {},
    };

    for (const section of HUB_SECTIONS) {
      expect(filterHubNavItems(section.items, snap, manager)).toHaveLength(
        section.items.length,
      );
    }
  });

  it('persona tablet: fermentação na produção; painel e fluxo nos painéis', () => {
    const snap = {
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: {
        interno_fermentacao: 'editar' as const,
        interno_painel: 'ler' as const,
      },
    };

    expect(
      filterHubNavItems(HUB_PRODUCAO_ITEMS, snap, manager).map((item) => item.href),
    ).toEqual(['/realizado/fermentacao', '/realizado/assadeiras']);
    expect(
      filterHubNavItems(HUB_PAINEIS_ITEMS, snap, manager).map((item) => item.href),
    ).toEqual([
      '/realizado/painel-producao',
      '/realizado/fluxo-processo',
      '/painel/evolucao-producao',
      '/painel/fermentacao',
      '/painel/forno',
      '/painel/embalagem',
    ]);
    expect(filterHubNavItems(HUB_PLANEJAMENTO_ITEMS, snap, manager)).toEqual([]);
    expect(filterHubNavItems(HUB_INSUMOS_ITEMS, snap, manager)).toEqual([]);
  });

  it('fermentação-only vê só o quadro da área', () => {
    const snap = {
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: { interno_fermentacao: 'editar' as const },
    };
    expect(
      filterHubNavItems(HUB_PAINEIS_ITEMS, snap, manager).map((item) => item.href),
    ).toEqual(['/painel/fermentacao']);
  });

  it('nível ler já libera o card do módulo', () => {
    const snap = {
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: {
        interno_ordens: 'ler' as const,
      },
    };

    const planejamento = filterHubNavItems(HUB_PLANEJAMENTO_ITEMS, snap, manager);
    expect(planejamento.map((item) => item.href)).toEqual(['/ordens-producao']);
  });

  it('mostra Ordens de Serviço a quem lê manutenção ou edita produção', () => {
    const secao = HUB_SECTIONS.find((section) => section.id === 'manutencao');
    const hrefs = (modulosEfetivos: UsuarioAuthzSnapshot['modulosEfetivos']) =>
      filterHubNavItems(
        secao?.items ?? [],
        {
          isSystemOwner: false,
          identidades: ['interno'],
          modulosEfetivos,
        },
        manager,
      ).map((item) => item.href);

    expect(hrefs({ interno_manutencao: 'ler' })).toContain('/manutencao');
    expect(hrefs({ interno_fermentacao: 'editar' })).toContain('/manutencao');
    expect(hrefs({ interno_forno: 'editar' })).toContain('/manutencao');
    expect(hrefs({ interno_embalagem: 'editar' })).toContain('/manutencao');
    expect(hrefs({ interno_manutencao: 'ler' })).toContain('/manutencao/preventiva');
    expect(hrefs({ interno_manutencao: 'ler' })).toContain('/manutencao/indicadores');
    expect(hrefs({ interno_fermentacao: 'editar' })).not.toContain(
      '/manutencao/preventiva',
    );
    expect(hrefs({ interno_fermentacao: 'editar' })).not.toContain(
      '/manutencao/indicadores',
    );
    expect(hrefs({ interno_fermentacao: 'editar' })).not.toContain('/manutencao/nova');
  });

  it('folha do hub só aparece para quem administra pessoas', () => {
    const hrefs = (nivel: 'ler' | 'administrar') =>
      filterHubNavItems(
        HUB_PESSOAS_ITEMS,
        {
          isSystemOwner: false,
          identidades: ['interno'],
          modulosEfetivos: { interno_pessoas: nivel },
        },
        manager,
      ).map((item) => item.href);
    expect(hrefs('ler')).not.toContain('/pessoas/folha');
    expect(hrefs('administrar')).toContain('/pessoas/folha');
    expect(hrefs('ler')).not.toContain('/pessoas/cargos');
    expect(hrefs('administrar')).toContain('/pessoas/cargos');
  });
});

describe('HubNavCard', () => {
  it('mantém o card inteiro como Link quando perdasHref está ausente', () => {
    const item: HubNavItem = {
      href: '/realizado/saidas',
      title: 'Saídas',
      description: 'Controle de saídas com meta e foto',
      icon: 'local_shipping',
      moduloId: 'interno_saidas',
    };

    const html = renderToStaticMarkup(createElement(HubNavCard, { item }));

    expect(html.startsWith('<a ')).toBe(true);
    expect(html).not.toContain('<article');
    expect(html).toContain('href="/realizado/saidas"');
    expect(html).toContain('aria-label="Acessar Saídas"');
  });

  it('usa article com dois links min-h-11 quando perdasHref está preenchido', () => {
    const item: HubNavItem = {
      href: '/realizado/fermentacao',
      perdasHref: '/perdas/fermentacao',
      title: 'Fermentação',
      description: 'Registro de produção da fermentação',
      icon: 'bakery_dining',
      moduloId: 'interno_fermentacao',
    };

    const html = renderToStaticMarkup(createElement(HubNavCard, { item }));
    const links = html.match(/<a [^>]+>[^<]*<\/a>/g) ?? [];

    expect(html.startsWith('<article')).toBe(true);
    expect(html).toContain('>Fermentação</h3>');
    expect(html).toContain('>Registro de produção da fermentação</p>');
    expect(links).toHaveLength(2);
    expect(links[0]).toContain('href="/realizado/fermentacao"');
    expect(links[0]).toContain('aria-label="Acessar Produção da Fermentação"');
    expect(links[0]).toContain('min-h-11');
    expect(links[0]).toContain('>Produção</a>');
    expect(links[1]).toContain('href="/perdas/fermentacao"');
    expect(links[1]).toContain('aria-label="Acessar Perdas da Fermentação"');
    expect(links[1]).toContain('min-h-11');
    expect(links[1]).toContain('>Perdas</a>');
  });

  it('usa "do Forno" nos rótulos dos dois links do Forno', () => {
    const item: HubNavItem = {
      href: '/realizado/forno',
      perdasHref: '/perdas/forno',
      title: 'Forno',
      description: 'Registro de produção do forno',
      icon: 'local_fire_department',
      moduloId: 'interno_forno',
    };

    const html = renderToStaticMarkup(createElement(HubNavCard, { item }));

    expect(html).toContain('aria-label="Acessar Produção do Forno"');
    expect(html).toContain('aria-label="Acessar Perdas do Forno"');
  });
});
