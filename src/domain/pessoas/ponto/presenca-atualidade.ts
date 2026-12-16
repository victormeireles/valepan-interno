const MINUTO_MS = 60_000;
/** O cron roda a cada 5 minutos: três rodadas perdidas já pedem aviso. */
const LIMITE_MINUTOS = 15;

/** Diz se a presença mostrada ainda representa o momento atual. */
export class PresencaAtualidade {
  minutos(sincronizadoEm: string, agora: string): number {
    return Math.max(0, Math.floor((Date.parse(agora) - Date.parse(sincronizadoEm)) / MINUTO_MS));
  }

  atrasada(sincronizadoEm: string, agora: string): boolean {
    return this.minutos(sincronizadoEm, agora) > LIMITE_MINUTOS;
  }

  duracao(minutos: number): string {
    if (minutos < 60) return `${minutos} min`;
    const horas = Math.floor(minutos / 60);
    if (horas >= 24) return horas < 48 ? '1 dia' : `${Math.floor(horas / 24)} dias`;
    const resto = minutos % 60;
    return resto === 0 ? `${horas}h` : `${horas}h${String(resto).padStart(2, '0')}`;
  }
}
