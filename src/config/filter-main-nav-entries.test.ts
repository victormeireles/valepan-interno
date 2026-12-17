import { describe, expect, it } from 'vitest';
import { InternoAccessManager } from '@/lib/auth/interno-access-manager';
import { filterMainNavEntries } from '@/config/filter-main-nav-entries';
import { MAIN_NAV_ENTRIES, type MainNavChild } from '@/config/main-nav-config';

function childHrefs(child: MainNavChild): string[] {
  if (child.type === 'group') {
    return child.children.flatMap((nested) => childHrefs(nested));
  }
  return [child.href];
}

describe('filterMainNavEntries', () => {
  const manager = new InternoAccessManager();

  it('owner vê todos os links', () => {
    const snap = {
      isSystemOwner: true,
      identidades: ['interno'],
      modulosEfetivos: {},
    };
    expect(filterMainNavEntries(MAIN_NAV_ENTRIES, snap, manager)).toHaveLength(
      MAIN_NAV_ENTRIES.length,
    );
  });

  it('tablet fermentação vê Início + Produção + Painéis + Manutenção (Ordens de Serviço)', () => {
    const snap = {
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: {
        interno_fermentacao: 'editar' as const,
        interno_painel: 'ler' as const,
      },
    };

    const entries = filterMainNavEntries(MAIN_NAV_ENTRIES, snap, manager);
    expect(entries.map((e) => (e.type === 'link' ? e.href : e.id))).toEqual([
      '/',
      'producao',
      'paineis',
      'manutencao',
    ]);

    const producao = entries.find((e) => e.type === 'group' && e.id === 'producao');
    expect(producao?.type === 'group' ? producao.children.map((c) => (c.type === 'group' ? c.id : c.href)) : []).toEqual([
      'fermentacao',
      '/realizado/assadeiras',
    ]);
    expect(producao?.type === 'group' ? producao.children.flatMap(childHrefs) : []).toEqual([
      '/realizado/fermentacao',
      '/perdas/fermentacao',
      '/realizado/assadeiras',
    ]);
    expect(producao?.type === 'group' && producao.match('/perdas/fermentacao')).toBe(true);
    expect(producao?.type === 'group' && producao.match('/realizado/forno')).toBe(false);

    const paineis = entries.find((e) => e.type === 'group' && e.id === 'paineis');
    expect(paineis?.type === 'group' ? paineis.children.flatMap(childHrefs) : []).toEqual([
      '/realizado/painel-producao',
      '/realizado/fluxo-processo',
      '/painel/evolucao-producao',
      '/painel/fermentacao',
      '/painel/forno',
      '/painel/embalagem',
    ]);

    const manutencao = entries.find((e) => e.type === 'group' && e.id === 'manutencao');
    expect(manutencao?.type === 'group' ? manutencao.children.flatMap(childHrefs) : []).toEqual([
      '/manutencao',
    ]);
  });

  it('quadro fermentação aparece com módulo da área ou com painel', () => {
    const soFerm = {
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: { interno_fermentacao: 'editar' as const },
    };
    const soPainel = {
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: { interno_painel: 'ler' as const },
    };
    const hrefs = (snap: typeof soFerm) => {
      const entries = filterMainNavEntries(MAIN_NAV_ENTRIES, snap, manager);
      const paineis = entries.find((e) => e.type === 'group' && e.id === 'paineis');
      return paineis?.type === 'group' ? paineis.children.flatMap(childHrefs) : [];
    };
    expect(hrefs(soFerm)).toContain('/painel/fermentacao');
    expect(hrefs(soFerm)).not.toContain('/painel/forno');
    expect(hrefs(soPainel)).toEqual(
      expect.arrayContaining([
        '/painel/fermentacao',
        '/painel/forno',
        '/painel/embalagem',
      ]),
    );
  });

  it('folha só aparece para quem administra pessoas', () => {
    const base = { isSystemOwner: false, identidades: ['interno'] };
    const hrefs = (nivel: 'ler' | 'editar' | 'administrar') => {
      const entries = filterMainNavEntries(
        MAIN_NAV_ENTRIES,
        { ...base, modulosEfetivos: { interno_pessoas: nivel } },
        manager,
      );
      const pessoas = entries.find((entry) => entry.type === 'group' && entry.id === 'pessoas');
      return pessoas?.type === 'group' ? pessoas.children.flatMap(childHrefs) : [];
    };
    expect(hrefs('ler')).not.toContain('/pessoas/folha');
    expect(hrefs('editar')).not.toContain('/pessoas/folha');
    expect(hrefs('administrar')).toContain('/pessoas/folha');
    expect(hrefs('ler')).not.toContain('/pessoas/cargos');
    expect(hrefs('editar')).not.toContain('/pessoas/cargos');
    expect(hrefs('administrar')).toContain('/pessoas/cargos');
  });
});
