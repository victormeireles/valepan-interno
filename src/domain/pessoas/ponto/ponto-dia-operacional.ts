const FUSO = 'America/Sao_Paulo';

export class PontoDiaOperacional {
  constructor(private readonly corteHora = 5) {}

  inicio(asOf: Date): Date {
    const partes = this.partes(asOf);
    const dia = partes.hour < this.corteHora ? this.diaAnterior(partes) : partes;
    return new Date(
      `${this.iso(dia.year, dia.month, dia.day)}T${String(this.corteHora).padStart(2, '0')}:00:00-03:00`,
    );
  }

  /** Datas de calendário (BRT) cobertas pela janela, para o download do AFD. */
  datas(asOf: Date): { inicio: string; fim: string } {
    const comeco = this.inicio(asOf);
    const fim = this.partes(asOf);
    const ini = this.partes(comeco);
    return {
      inicio: this.iso(ini.year, ini.month, ini.day),
      fim: this.iso(fim.year, fim.month, fim.day),
    };
  }

  private diaAnterior(partes: { year: number; month: number; day: number; hour: number }) {
    const cursor = new Date(Date.UTC(partes.year, partes.month - 1, partes.day));
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    return {
      year: cursor.getUTCFullYear(),
      month: cursor.getUTCMonth() + 1,
      day: cursor.getUTCDate(),
      hour: partes.hour,
    };
  }

  private iso(year: number, month: number, day: number): string {
    return [
      String(year).padStart(4, '0'),
      String(month).padStart(2, '0'),
      String(day).padStart(2, '0'),
    ].join('-');
  }

  private partes(asOf: Date): { year: number; month: number; day: number; hour: number } {
    const fmt = new Intl.DateTimeFormat('en-CA', {
      timeZone: FUSO,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      hourCycle: 'h23',
    });
    const partes = Object.fromEntries(fmt.formatToParts(asOf).map((parte) => [parte.type, parte.value]));
    return {
      year: Number(partes.year),
      month: Number(partes.month),
      day: Number(partes.day),
      hour: Number(partes.hour),
    };
  }
}
