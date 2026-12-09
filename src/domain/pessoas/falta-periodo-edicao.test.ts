import { describe, expect, it } from 'vitest';
import { FaltaPeriodoEdicao } from './falta-periodo-edicao';

describe('FaltaPeriodoEdicao', () => {
  const edicao = new FaltaPeriodoEdicao();

  it('marca os dias novos ao esticar e preserva o intervalo salvo', () => {
    const inicial = edicao.estadoInicial([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
    const esticado = edicao.aoMudarFim(inicial, '2026-12-05');

    expect(esticado.marcados).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
    ]);
  });

  it('mantém o domingo desmarcado que já era um buraco do período', () => {
    const inicial = edicao.estadoInicial(['2026-11-07', '2026-11-09']);
    const esticado = edicao.aoMudarFim(inicial, '2026-11-11');

    expect(esticado.marcados).toEqual(['2026-11-07', '2026-11-09', '2026-11-10', '2026-11-11']);
  });

  it('tira os dias que ficaram de fora do novo fim', () => {
    const inicial = edicao.estadoInicial(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03']);
    const curto = edicao.aoMudarFim(inicial, '2026-12-01');

    expect(curto.marcados).toEqual(['2026-11-30', '2026-12-01']);
    expect(curto.erro).toBe('');
  });

  it('guarda o erro do período invertido sem apagar a seleção anterior', () => {
    const inicial = edicao.estadoInicial(['2026-11-30', '2026-12-03']);
    const invalido = edicao.aoMudarFim(inicial, '2026-11-01');

    expect(invalido.erro).toMatch(/inválido/);
    expect(invalido.marcados).toEqual(inicial.marcados);
  });

  it('abre vários dias a partir de uma falta única', () => {
    const inicial = edicao.estadoInicial(['2026-11-30']);
    const varios = edicao.aoAlternarPeriodo(inicial, true);
    const esticado = edicao.aoMudarFim(varios, '2026-12-02');

    expect(esticado.marcados).toEqual(['2026-11-30', '2026-12-01', '2026-12-02']);
  });
});
