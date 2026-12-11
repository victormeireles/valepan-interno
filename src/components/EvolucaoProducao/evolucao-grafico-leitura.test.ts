import { describe, expect, it } from 'vitest';
import type { PontoDia, PontoSemana } from '@/domain/evolucao-producao/evolucao-tipos';
import { divisorDaSemana, valoresDaSemana } from './evolucao-grafico-leitura';

const SEMANA: PontoSemana = {
  inicio: '2026-12-07',
  fim: '2026-12-13',
  rotulo: '07–13/12',
  parcial: true,
  boleado: { lt: 70, cx: 0, un: 0 },
  assado: { lt: 35, cx: 0, un: 0 },
  embalado: { lt: 14, cx: 0, un: 0 },
};

describe('leitura do gráfico semanal', () => {
  it('divide a semana fechada por 7 dias', () => {
    const valores = valoresDaSemana(SEMANA, seteDias(false), 'lt', 'media');
    expect(valores.boleado).toBe(10);
    expect(valores.embalado).toBe(2);
  });

  it('na semana parcial divide só pelos dias já começados', () => {
    const dias = [...seteDias(false).slice(0, 5), dia(true), dia(true)];
    expect(divisorDaSemana(dias)).toBe(5);
    expect(valoresDaSemana(SEMANA, dias, 'lt', 'media').boleado).toBe(14);
  });

  it('no total mantém o volume da semana', () => {
    expect(valoresDaSemana(SEMANA, seteDias(false), 'lt', 'total').boleado).toBe(70);
  });
});

function seteDias(futuro: boolean): PontoDia[] {
  return Array.from({ length: 7 }, () => dia(futuro));
}

function dia(futuro: boolean): PontoDia {
  return {
    data: '2026-12-07',
    rotulo: 'seg',
    parcial: false,
    futuro,
    boleado: { lt: 0, cx: 0, un: 0 },
    assado: { lt: 0, cx: 0, un: 0 },
    embalado: { lt: 0, cx: 0, un: 0 },
  };
}
