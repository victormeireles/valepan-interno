import { describe, expect, it } from 'vitest';
import { abaDaBusca, filtroDaBusca, urlEvolucao } from './evolucao-url';

describe('url da evolução', () => {
  it('guarda aba, filtro e semana', () => {
    const url = urlEvolucao({
      filtro: { inicio: '2026-12-01', fim: '2026-12-10', familiaId: 'hb', produtoId: '' },
      aba: 'rendimento',
      semana: '2026-12-07',
      unidade: 'cx',
      leitura: 'total',
    });
    const params = new URLSearchParams(url.split('?')[1]);
    expect(filtroDaBusca(params)).toMatchObject({ inicio: '2026-12-01', familiaId: 'hb', produtoId: '' });
    expect(abaDaBusca(params)).toBe('rendimento');
    expect(params.get('semana')).toBe('2026-12-07');
    expect(params.get('unidade')).toBe('cx');
    expect(params.get('leitura')).toBe('total');
  });

  it('omite o mês até ontem quando as datas estão em branco', () => {
    expect(urlEvolucao({
      filtro: { inicio: '', fim: '', familiaId: '', produtoId: '' },
      aba: 'volume',
      semana: null,
      unidade: 'lt',
      leitura: 'media',
    })).toBe('/painel/evolucao-producao');
  });
});
