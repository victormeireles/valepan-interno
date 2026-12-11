import { describe, expect, it } from 'vitest';
import { recortarSemanas } from './evolucao-grafico-semanas';

const SEMANAS = ['01', '02', '03', '04', '05', '06', '07', '08'].map((inicio) => ({ inicio }));

describe('recorte do gráfico semanal', () => {
  it('mostra as últimas quando a selecionada está no fim', () => {
    expect(recortarSemanas(SEMANAS, '08', 6).map((item) => item.inicio)).toEqual([
      '03', '04', '05', '06', '07', '08',
    ]);
  });

  it('acompanha a semana selecionada quando ela é mais antiga', () => {
    expect(recortarSemanas(SEMANAS, '02', 6).map((item) => item.inicio)).toEqual([
      '01', '02', '03', '04', '05', '06',
    ]);
  });
});
