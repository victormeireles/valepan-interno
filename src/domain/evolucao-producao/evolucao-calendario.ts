import { addCalendarDaysISO } from '@/lib/utils/date-utils';

export function diasInclusivos(inicio: string, fim: string): number {
  if (!inicio || !fim || fim < inicio) return 1;
  return diasEntre(inicio, fim) + 1;
}

export function diasEntre(inicio: string, fim: string): number {
  const [anoInicio, mesInicio, diaInicio] = inicio.split('-').map(Number);
  const [anoFim, mesFim, diaFim] = fim.split('-').map(Number);
  const a = Date.UTC(anoInicio, mesInicio - 1, diaInicio);
  const b = Date.UTC(anoFim, mesFim - 1, diaFim);
  return Math.round((b - a) / 86400000);
}

export function ultimoDiaDoMes(ano: number, mes: number): number {
  return new Date(Date.UTC(ano, mes, 0)).getUTCDate();
}

export class EvolucaoSemana {
  segunda(iso: string): string {
    const [ano, mes, dia] = iso.split('-').map(Number);
    const dow = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay();
    const delta = dow === 0 ? -6 : 1 - dow;
    return addCalendarDaysISO(iso, delta);
  }

  ultimas(hoje: string, quantidade = 12): { inicio: string; fim: string; parcial: boolean }[] {
    const segundaAtual = this.segunda(hoje);
    const semanas: { inicio: string; fim: string; parcial: boolean }[] = [];
    for (let indice = quantidade - 1; indice >= 0; indice -= 1) {
      const inicio = addCalendarDaysISO(segundaAtual, -7 * indice);
      const fim = addCalendarDaysISO(inicio, 6);
      semanas.push({ inicio, fim, parcial: hoje >= inicio && hoje <= fim });
    }
    return semanas;
  }

  dias(inicio: string): string[] {
    return Array.from({ length: 7 }, (_, indice) => addCalendarDaysISO(inicio, indice));
  }
}
