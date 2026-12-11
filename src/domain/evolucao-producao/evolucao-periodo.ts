import { addCalendarDaysISO, getBrazilCalendarDateTimeFromInstant } from '@/lib/utils/date-utils';
import { diasEntre, ultimoDiaDoMes } from './evolucao-calendario';
import type { RecorteEvolucao } from './evolucao-tipos';

export type ComparacaoPeriodo = {
  atual: RecorteEvolucao;
  anterior: RecorteEvolucao;
  recortesDiferentes: boolean;
  aviso: string | null;
  rotuloAtual: string;
  rotuloAnterior: string;
};

const ISO_DIA = /^\d{4}-\d{2}-\d{2}$/;

export class EvolucaoPeriodo {
  compararMesAteOntem(agora: Date): ComparacaoPeriodo {
    const civil = getBrazilCalendarDateTimeFromInstant(agora);
    const ontem = addCalendarDaysISO(civil.dateISO, -1);
    const [ano, mes, dia] = ontem.split('-').map(Number);
    const atual: RecorteEvolucao = {
      inicio: `${ano}-${pad(mes)}-01`,
      fim: ontem,
      corteMinutos: null,
    };
    const anterior = this.mesAnterior(ano, mes, dia);
    return this.fechar(atual, anterior, !anterior.fim.endsWith(`-${pad(dia)}`));
  }

  compararPersonalizado(inicio: string, fim: string, agora: Date): ComparacaoPeriodo {
    this.validarDatas(inicio, fim);
    const hoje = getBrazilCalendarDateTimeFromInstant(agora);
    const corte = fim === hoje.dateISO ? hoje.hour * 60 + hoje.minute : null;
    const atual: RecorteEvolucao = { inicio, fim, corteMinutos: corte };
    const span = diasEntre(inicio, fim);
    const fimAnterior = addCalendarDaysISO(inicio, -1);
    const anterior: RecorteEvolucao = {
      inicio: addCalendarDaysISO(fimAnterior, -span),
      fim: fimAnterior,
      corteMinutos: corte,
    };
    return this.fechar(atual, anterior, false);
  }

  contem(recorte: RecorteEvolucao, data: string, minutos: number): boolean {
    if (data < recorte.inicio || data > recorte.fim) return false;
    if (data < recorte.fim || recorte.corteMinutos == null) return true;
    return minutos <= recorte.corteMinutos;
  }

  private mesAnterior(ano: number, mes: number, dia: number): RecorteEvolucao {
    const mesAnterior = mes === 1 ? 12 : mes - 1;
    const anoAnterior = mes === 1 ? ano - 1 : ano;
    const limite = ultimoDiaDoMes(anoAnterior, mesAnterior);
    const diaAnterior = Math.min(dia, limite);
    return {
      inicio: `${anoAnterior}-${pad(mesAnterior)}-01`,
      fim: `${anoAnterior}-${pad(mesAnterior)}-${pad(diaAnterior)}`,
      corteMinutos: null,
    };
  }

  private fechar(atual: RecorteEvolucao, anterior: RecorteEvolucao, diferentes: boolean): ComparacaoPeriodo {
    return {
      atual,
      anterior,
      recortesDiferentes: diferentes,
      aviso: diferentes ? this.avisoMesCurto(atual, anterior) : null,
      rotuloAtual: rotuloRecorte(atual),
      rotuloAnterior: rotuloRecorte(anterior),
    };
  }

  private avisoMesCurto(atual: RecorteEvolucao, anterior: RecorteEvolucao): string {
    const diaAtual = Number(atual.fim.slice(8, 10));
    const diaAnterior = Number(anterior.fim.slice(8, 10));
    return `O mês anterior termina no dia ${diaAnterior}. A comparação usa até esse dia, não até o dia ${diaAtual}.`;
  }

  private validarDatas(inicio: string, fim: string): void {
    if (!ISO_DIA.test(inicio) || !ISO_DIA.test(fim)) {
      throw new Error('Período inválido: use datas no formato AAAA-MM-DD.');
    }
    if (inicio > fim) {
      throw new Error('Período inválido: a data inicial é posterior à final.');
    }
  }
}

export function rotuloRecorte(recorte: RecorteEvolucao): string {
  const faixa = faixaDias(recorte.inicio, recorte.fim);
  if (recorte.corteMinutos == null) return faixa;
  return `${faixa} ${rotuloCorte(recorte.corteMinutos)}`;
}

function faixaDias(inicio: string, fim: string): string {
  const [anoInicio, mesInicio, diaInicio] = inicio.split('-');
  const [anoFim, mesFim, diaFim] = fim.split('-');
  if (inicio === fim) return `${diaInicio}/${mesInicio}`;
  if (anoInicio === anoFim && mesInicio === mesFim) return `${diaInicio}–${diaFim}/${mesInicio}`;
  if (anoInicio === anoFim) return `${diaInicio}/${mesInicio}–${diaFim}/${mesFim}`;
  return `${diaInicio}/${mesInicio}/${anoInicio.slice(2)}–${diaFim}/${mesFim}/${anoFim.slice(2)}`;
}

function rotuloCorte(minutos: number): string {
  const hora = Math.floor(minutos / 60);
  const minuto = minutos % 60;
  if (minuto === 0) return `até ${hora}h`;
  return `até ${hora}h${String(minuto).padStart(2, '0')}`;
}

function pad(valor: number): string {
  return String(valor).padStart(2, '0');
}
