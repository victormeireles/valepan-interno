import { ControleMofoCalendario } from './controle-mofo-calendario';
import {
  ControleMofoClimaRotulo,
  type CortesClima,
  type RotuloClima,
} from './controle-mofo-clima-rotulo';

export interface DiaGravado {
  data: string;
  preenchido: boolean;
}

export interface LeituraClima {
  data: string;
  url: string;
  tempMin: number | null;
  tempMax: number | null;
  chuvaMm: number | null;
  falhou: boolean;
}

export interface GravacaoClima {
  data: string;
  tempMin: number;
  tempMax: number;
  chuvaMm: number;
  rotulo: RotuloClima;
}

export interface PlanoClima {
  gravar: GravacaoClima[];
  buracos: string[];
  falhasUrl: string[];
}

export class ControleMofoClimaPlano {
  constructor(
    private readonly calendario = new ControleMofoCalendario(),
    private readonly rotulo = new ControleMofoClimaRotulo(),
  ) {}

  montar(hoje: string, gravados: DiaGravado[], leituras: LeituraClima[], cortes: CortesClima): PlanoClima {
    const preenchidos = new Set(gravados.filter((dia) => dia.preenchido).map((dia) => dia.data));
    const porData = new Map(leituras.map((leitura) => [leitura.data, leitura]));
    const plano: PlanoClima = { gravar: [], buracos: [], falhasUrl: [] };

    for (const data of this.calendario.janelaEncerrada(hoje)) {
      if (preenchidos.has(data)) continue;
      const leitura = porData.get(data);
      if (!leitura) continue;
      if (leitura.falhou) {
        plano.falhasUrl.push(leitura.url);
        continue;
      }
      if (leitura.tempMin == null || leitura.tempMax == null || leitura.chuvaMm == null) {
        plano.buracos.push(data);
        continue;
      }
      plano.gravar.push({
        data,
        tempMin: leitura.tempMin,
        tempMax: leitura.tempMax,
        chuvaMm: leitura.chuvaMm,
        rotulo: this.rotulo.aplicar(leitura.tempMax, leitura.chuvaMm, cortes),
      });
    }

    return plano;
  }
}
