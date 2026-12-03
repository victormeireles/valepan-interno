import { describe, expect, it } from 'vitest';
import { CORTES_INICIAIS, ControleMofoClimaRotulo } from './controle-mofo-clima-rotulo';

const rotulo = new ControleMofoClimaRotulo();

describe('ControleMofoClimaRotulo', () => {
  it('separa sem chuva, moderada e forte nas bordas', () => {
    expect(rotulo.aplicar(28, 4.9, CORTES_INICIAIS).chuvaRotulo).toBe('sem_chuva');
    expect(rotulo.aplicar(28, 5, CORTES_INICIAIS).chuvaRotulo).toBe('moderada');
    expect(rotulo.aplicar(28, 25, CORTES_INICIAIS).chuvaRotulo).toBe('moderada');
    expect(rotulo.aplicar(28, 25.1, CORTES_INICIAIS).chuvaRotulo).toBe('forte');
  });

  it('calor forte é independente da chuva', () => {
    expect(rotulo.aplicar(33, 0, CORTES_INICIAIS)).toEqual({
      chuvaRotulo: 'sem_chuva',
      calorForte: true,
    });
    expect(rotulo.aplicar(32.9, 30, CORTES_INICIAIS).calorForte).toBe(false);
  });
});
