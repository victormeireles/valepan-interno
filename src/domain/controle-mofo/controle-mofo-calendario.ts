export class ControleMofoCalendario {
  dia(agora: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(agora);
  }

  isoDia(iso: string, dias: number): string {
    const data = new Date(`${iso}T12:00:00Z`);
    data.setUTCDate(data.getUTCDate() + dias);
    return data.toISOString().slice(0, 10);
  }

  anteriorUtil(iso: string): string {
    let cursor = this.isoDia(iso, -1);
    while (!this.util(cursor)) cursor = this.isoDia(cursor, -1);
    return cursor;
  }

  janelaEncerrada(hoje: string): string[] {
    return Array.from({ length: 30 }, (_, i) => this.isoDia(hoje, i - 30));
  }

  fimDeSemana(iso: string): boolean {
    return !this.util(iso);
  }

  private util(iso: string): boolean {
    const semana = new Date(`${iso}T12:00:00Z`).getUTCDay();
    return semana >= 1 && semana <= 5;
  }
}
