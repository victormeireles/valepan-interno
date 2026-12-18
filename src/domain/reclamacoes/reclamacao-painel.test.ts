import { describe, expect, it } from 'vitest';
import { reclamacaoEmCaixas } from './reclamacao-caixas';
import { filtroDaLista, reclamacaoFiltroPadrao } from './reclamacao-filtro';
import { montarReclamacaoPainel } from './reclamacao-painel';
import { inicioDaSemana, periodoDoPainel } from './reclamacao-painel-periodo';
import type { ReclamacaoPainelItem } from './reclamacao-types';

const hoje = '2026-12-18';

function item(
  dataFabricacao: string,
  caixas: number | null,
  extra: Partial<ReclamacaoPainelItem> = {},
): ReclamacaoPainelItem {
  return {
    clienteId: 'c1',
    categoriaId: 'k1',
    categoriaNome: 'Mofado',
    dataFabricacao,
    dataProblema: '2026-12-10',
    caixas,
    ...extra,
  };
}

const itens = [
  item('2026-09-21', 100),
  item('2026-09-21', 30, { clienteId: 'c2' }),
  item('2026-09-16', 60),
  item('2026-12-15', 2, { categoriaId: 'k2', categoriaNome: 'Duro' }),
  item('2026-12-15', null),
  item('2026-01-01', 500),
];

function montar(base: 'fabricacao' | 'problema' = 'fabricacao') {
  return montarReclamacaoPainel({
    itens,
    base,
    periodo: periodoDoPainel({ de: null, ate: null }, hoje),
    embaladas:
      base === 'fabricacao'
        ? [
            { semana: '2026-09-14', caixas: 1000 },
            { semana: '2026-09-21', caixas: 10000 },
          ]
        : [],
    hoje,
  });
}

describe('painel de reclamações', () => {
  it('converte pacotes em caixas', () => {
    const embalagem = { unidadesPorCaixa: 48, unidadesPorPacote: 6 };
    expect(reclamacaoEmCaixas(4, 'pacotes', embalagem)).toBe(0.5);
    expect(reclamacaoEmCaixas(4, 'caixas', embalagem)).toBe(4);
    expect(reclamacaoEmCaixas(null, null, embalagem)).toBeNull();
  });

  it('semana começa na segunda', () => {
    expect(inicioDaSemana('2026-09-20')).toBe('2026-09-14');
    expect(inicioDaSemana('2026-09-21')).toBe('2026-09-21');
  });

  it('soma o período e ignora o que está fora', () => {
    const painel = montar();
    expect(painel.caixas).toBe(192);
    expect(painel.reclamacoes).toBe(5);
    expect(painel.semQuantidade).toBe(1);
    expect(painel.principal).toMatchObject({ nome: 'Mofado', caixas: 190 });
    expect(painel.semanas[0].inicio).toBe('2026-09-14');
    expect(painel.pioresDias[0]).toMatchObject({
      data: '2026-09-21',
      caixas: 130,
      clientes: 2,
    });
  });

  it('a pior semana usa a taxa, não o volume', () => {
    expect(montar().piorSemana).toMatchObject({ inicio: '2026-09-14', porMil: 60 });
  });

  it('sem taxa nem semana aberta quando a base é o problema', () => {
    const { semanas, piorSemana } = montar('problema');
    expect(semanas.every((s) => s.porMil == null && !s.aberta)).toBe(true);
    expect(piorSemana?.inicio).toBe('2026-12-07');
  });

  it('marca como abertas as semanas de até 21 dias', () => {
    const abertas = montar().semanas.filter((s) => s.aberta);
    expect(abertas.map((s) => s.inicio)).toEqual([
      '2026-11-23',
      '2026-11-30',
      '2026-12-07',
      '2026-12-14',
    ]);
  });

  it('lista abre em 30 dias e o painel mantém 26 semanas', () => {
    const filtro = reclamacaoFiltroPadrao(hoje);
    expect(filtro).toMatchObject({ de: '2026-11-19', ate: hoje });
    expect(periodoDoPainel(filtro, hoje)).toEqual({ inicio: '2026-06-22', fim: hoje });
    const recorte = { inicio: '2026-09-14', fim: '2026-09-20' };
    expect(filtroDaLista(filtro, recorte)).toMatchObject({
      de: '2026-09-14',
      ate: '2026-09-20',
    });
  });
});
