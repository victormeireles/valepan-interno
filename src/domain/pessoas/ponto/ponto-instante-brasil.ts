const FUSO_BRASIL_OFFSET = '-03:00';

export class PontoInstanteBrasil {
  deParede(ano: number, mes: number, dia: number, hora: number, minuto: number): Date {
    const data = [
      String(ano).padStart(4, '0'),
      String(mes).padStart(2, '0'),
      String(dia).padStart(2, '0'),
    ].join('-');
    const horaTexto = `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}:00`;
    return new Date(`${data}T${horaTexto}${FUSO_BRASIL_OFFSET}`);
  }

  deIsoSemFuso(valor: string): Date | null {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(valor);
    if (!match) return null;
    return this.deParede(
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
    );
  }
}
