const PADRAO_DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;
const DIAS_ANTERIORES_PADRAO = -6;

export type PeriodoProducaoPerda = {
  inicio: string;
  fim: string;
};

export class ProducaoPerdaPeriodo {
  somarDias(iso: string, dias: number): string {
    const [ano, mes, dia] = iso.split('-').map(Number);
    const dataUtc = new Date(0);
    dataUtc.setUTCFullYear(ano, mes - 1, dia + dias);
    const anoFormatado = String(dataUtc.getUTCFullYear()).padStart(4, '0');
    const mesFormatado = String(dataUtc.getUTCMonth() + 1).padStart(2, '0');
    const diaFormatado = String(dataUtc.getUTCDate()).padStart(2, '0');
    return `${anoFormatado}-${mesFormatado}-${diaFormatado}`;
  }

  padrao(hoje: string): PeriodoProducaoPerda {
    return {
      inicio: this.somarDias(hoje, DIAS_ANTERIORES_PADRAO),
      fim: hoje,
    };
  }

  buscavel(inicio: string, fim: string): boolean {
    if (!this.dataIsoValida(inicio) || !this.dataIsoValida(fim)) {
      return false;
    }
    return inicio <= fim;
  }

  private dataIsoValida(valor: string): boolean {
    if (!PADRAO_DATA_ISO.test(valor)) {
      return false;
    }
    return this.somarDias(valor, 0) === valor;
  }
}

const calculadoraPeriodo = new ProducaoPerdaPeriodo();

export function isoMaisDias(iso: string, dias: number): string {
  return calculadoraPeriodo.somarDias(iso, dias);
}

export function periodoPadrao(hoje: string): PeriodoProducaoPerda {
  return calculadoraPeriodo.padrao(hoje);
}

export function periodoBuscavel(inicio: string, fim: string): boolean {
  return calculadoraPeriodo.buscavel(inicio, fim);
}
