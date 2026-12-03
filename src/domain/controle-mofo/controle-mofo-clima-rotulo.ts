export interface CortesClima {
  moderadaMm: number;
  forteMm: number;
  calorC: number;
}

export type ChuvaRotulo = 'sem_chuva' | 'moderada' | 'forte';

export interface RotuloClima {
  chuvaRotulo: ChuvaRotulo;
  calorForte: boolean;
}

export const CORTES_INICIAIS: CortesClima = { moderadaMm: 5, forteMm: 25, calorC: 33 };

export class ControleMofoClimaRotulo {
  aplicar(tempMax: number, chuvaMm: number, cortes: CortesClima): RotuloClima {
    const chuvaRotulo: ChuvaRotulo =
      chuvaMm < cortes.moderadaMm ? 'sem_chuva' : chuvaMm <= cortes.forteMm ? 'moderada' : 'forte';
    return { chuvaRotulo, calorForte: tempMax >= cortes.calorC };
  }
}
