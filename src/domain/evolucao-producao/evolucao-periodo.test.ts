import { describe, expect, it } from 'vitest';
import { EvolucaoPeriodo } from './evolucao-periodo';
import { EvolucaoSemana, diasInclusivos } from './evolucao-calendario';

describe('diasInclusivos', () => {
  it('conta o primeiro e o último dia do recorte', () => {
    expect(diasInclusivos('2026-12-01', '2026-12-11')).toBe(11);
    expect(diasInclusivos('2026-12-11', '2026-12-11')).toBe(1);
  });
});

describe('EvolucaoPeriodo', () => {
  const periodo = new EvolucaoPeriodo();

  it('compara o mês até ontem, com os dias fechados', () => {
    const comparacao = periodo.compararMesAteOntem(new Date('2026-12-11T15:00:00.000Z'));
    expect(comparacao.atual).toEqual({ inicio: '2026-12-01', fim: '2026-12-10', corteMinutos: null });
    expect(comparacao.anterior).toEqual({ inicio: '2026-11-01', fim: '2026-11-10', corteMinutos: null });
    expect(comparacao.rotuloAtual).toBe('01–10/12');
    expect(comparacao.rotuloAnterior).toBe('01–10/11');
    expect(comparacao.aviso).toBeNull();
  });

  it('no dia 1 usa o mês anterior completo', () => {
    const comparacao = periodo.compararMesAteOntem(new Date('2026-12-01T15:00:00.000Z'));
    expect(comparacao.atual).toEqual({ inicio: '2026-11-01', fim: '2026-11-30', corteMinutos: null });
    expect(comparacao.anterior.fim).toBe('2026-10-30');
    expect(comparacao.aviso).toBeNull();
  });

  it('encurta o mês anterior quando o dia não existe e avisa', () => {
    const comparacao = periodo.compararMesAteOntem(new Date('2026-04-01T15:00:00.000Z'));
    expect(comparacao.atual.fim).toBe('2026-03-31');
    expect(comparacao.anterior.fim).toBe('2026-02-28');
    expect(comparacao.recortesDiferentes).toBe(true);
    expect(comparacao.aviso).toContain('dia 28');
  });

  it('corta o último dia no horário informado', () => {
    const recorte = {
      inicio: '2026-12-01',
      fim: '2026-12-10',
      corteMinutos: 12 * 60 + 28,
    };
    expect(periodo.contem(recorte, '2026-12-09', 23 * 60)).toBe(true);
    expect(periodo.contem(recorte, '2026-12-10', 12 * 60 + 28)).toBe(true);
    expect(periodo.contem(recorte, '2026-12-10', 12 * 60 + 29)).toBe(false);
  });

  it('marca a semana em curso como parcial', () => {
    const semanas = new EvolucaoSemana().ultimas('2026-12-10');
    expect(semanas).toHaveLength(12);
    expect(semanas.at(-1)).toMatchObject({ inicio: '2026-12-07', fim: '2026-12-13', parcial: true });
    expect(semanas[0].parcial).toBe(false);
    expect(new EvolucaoSemana().segunda('2026-12-13')).toBe('2026-12-07');
  });
});
