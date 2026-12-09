import { addCalendarDaysISO } from '@/lib/utils/date-utils';

/** Domingo não trabalha. A partir de 01/12/2026, sábado também não. */
export class CalendarioDiaUtil {
  static readonly semSabadoDesde = '2026-12-01';

  ehUtil(iso: string): boolean {
    const semana = this.diaSemana(iso);
    if (semana === 0) return false;
    return this.contaComoFalta(iso);
  }

  contaComoFalta(iso: string): boolean {
    return this.diaSemana(iso) !== 6 || iso < CalendarioDiaUtil.semSabadoDesde;
  }

  recadoSabado(): string {
    return 'Sábado não conta como falta a partir de 01/12/2026.';
  }

  proximoUtil(iso: string): string {
    let cursor = addCalendarDaysISO(iso, 1);
    while (!this.ehUtil(cursor)) cursor = addCalendarDaysISO(cursor, 1);
    return cursor;
  }

  contarUteis(de: string, ate: string): number {
    if (ate < de) return 0;
    let total = 0;
    let cursor = de;
    while (cursor <= ate) {
      if (this.ehUtil(cursor)) total += 1;
      cursor = addCalendarDaysISO(cursor, 1);
    }
    return total;
  }

  private diaSemana(iso: string): number {
    const [ano, mes, dia] = iso.split('-').map(Number);
    return new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
  }
}
