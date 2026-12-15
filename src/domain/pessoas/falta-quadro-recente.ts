import { addCalendarDaysISO } from '@/lib/utils/date-utils';
import { FaltaPeriodoMarca, type DiaComMedida, type PeriodoMarcado } from './falta-periodo-marca';

export type FaltaQuadroDia = DiaComMedida & {
  codigo: string;
  cancelada: boolean;
};

export class FaltaQuadroRecente {
  static readonly dias = 30;

  constructor(private readonly marcas = new FaltaPeriodoMarca()) {}

  periodo(hoje: string): { inicio: string; fim: string } {
    return { inicio: addCalendarDaysISO(hoje, -FaltaQuadroRecente.dias), fim: hoje };
  }

  porCodigo(faltas: FaltaQuadroDia[]): Map<string, PeriodoMarcado[]> {
    const mapa = new Map<string, PeriodoMarcado[]>();
    for (const [codigo, dias] of this.agrupar(faltas)) {
      const periodos = this.marcas.listar(dias);
      if (periodos.length > 0) mapa.set(codigo, periodos);
    }
    return mapa;
  }

  private agrupar(faltas: FaltaQuadroDia[]): Map<string, DiaComMedida[]> {
    const grupos = new Map<string, DiaComMedida[]>();
    for (const falta of faltas) {
      if (falta.cancelada || !falta.codigo) continue;
      const atuais = grupos.get(falta.codigo) ?? [];
      atuais.push(falta);
      grupos.set(falta.codigo, atuais);
    }
    return grupos;
  }
}
