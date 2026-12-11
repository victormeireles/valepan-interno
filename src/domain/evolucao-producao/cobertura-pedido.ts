import { addCalendarDaysISO } from '@/lib/utils/date-utils';
import { ordemPassaFiltro } from './evolucao-filtro';
import { MEDIDAS_ZERADAS, somarMedidas } from './medida-equivalente';
import type {
  CoberturaDoPedido,
  EtapaEvolucao,
  FatorOrdem,
  FiltroEvolucao,
  LancamentoNormalizado,
  MedidasEquivalentes,
  OrdemContexto,
  RecorteEvolucao,
  VolumeDasOrdens,
} from './evolucao-tipos';

const CORTE_SEIS_HORAS = 6 * 60;

export class CoberturaPedido {
  calcular(input: {
    ordens: OrdemContexto[];
    lancamentos: LancamentoNormalizado[];
    recorte: RecorteEvolucao;
    filtro: FiltroEvolucao;
    hoje: string;
    agoraMinutos: number;
  }): VolumeDasOrdens {
    const doRecorte = input.ordens.filter(
      (ordem) => ordem.data >= input.recorte.inicio && ordem.data <= input.recorte.fim && ordemPassaFiltro(ordem, input.filtro),
    );
    return this.resumo(doRecorte, lancamentosPorOrdem(input.lancamentos), input.hoje, input.agoraMinutos);
  }

  porDia(input: {
    ordens: OrdemContexto[];
    lancamentos: LancamentoNormalizado[];
    filtro: FiltroEvolucao;
    hoje: string;
    agoraMinutos: number;
  }): Record<string, CoberturaDoPedido> {
    const porOrdem = lancamentosPorOrdem(input.lancamentos);
    const porData = new Map<string, OrdemContexto[]>();
    for (const ordem of input.ordens) {
      if (!ordemPassaFiltro(ordem, input.filtro)) continue;
      const lista = porData.get(ordem.data);
      if (lista) lista.push(ordem);
      else porData.set(ordem.data, [ordem]);
    }
    const mapa: Record<string, CoberturaDoPedido> = {};
    for (const [data, doDia] of porData) mapa[data] = this.resumo(doDia, porOrdem, input.hoje, input.agoraMinutos);
    return mapa;
  }

  private resumo(
    ordens: OrdemContexto[],
    porOrdem: Map<string, LancamentoNormalizado[]>,
    hoje: string,
    agoraMinutos: number,
  ): VolumeDasOrdens {
    const fechadas = ordens.filter((ordem) => this.fechada(ordem, hoje, agoraMinutos));
    const etapas = this.somarEtapas(fechadas, porOrdem, hoje, agoraMinutos);
    return {
      pedido: fechadas.reduce((total, ordem) => somarMedidas(total, pedidoDaOrdem(ordem.fator)), { ...MEDIDAS_ZERADAS }),
      ...etapas,
      ordens: fechadas.length,
      abertas: ordens.length - fechadas.length,
    };
  }

  private fechada(ordem: OrdemContexto, hoje: string, agoraMinutos: number): boolean {
    if (ordem.fermentacaoFinalizada) return true;
    const ontem = addCalendarDaysISO(hoje, -1);
    if (ordem.data < ontem) return true;
    return ordem.data === ontem && agoraMinutos >= CORTE_SEIS_HORAS;
  }

  private somarEtapas(
    ordens: OrdemContexto[],
    porOrdem: Map<string, LancamentoNormalizado[]>,
    hoje: string,
    agoraMinutos: number,
  ): Record<EtapaEvolucao, MedidasEquivalentes> {
    const totais: Record<EtapaEvolucao, MedidasEquivalentes> = {
      boleado: { ...MEDIDAS_ZERADAS },
      assado: { ...MEDIDAS_ZERADAS },
      embalado: { ...MEDIDAS_ZERADAS },
    };
    for (const ordem of ordens) {
      for (const item of porOrdem.get(ordem.id) ?? []) {
        if (!ateAgora(item, hoje, agoraMinutos)) continue;
        totais[item.etapa] = somarMedidas(totais[item.etapa], item.medidas);
      }
    }
    return totais;
  }
}

function lancamentosPorOrdem(lancamentos: LancamentoNormalizado[]): Map<string, LancamentoNormalizado[]> {
  const mapa = new Map<string, LancamentoNormalizado[]>();
  for (const item of lancamentos) {
    if (!item.ordemId) continue;
    const lista = mapa.get(item.ordemId);
    if (lista) lista.push(item);
    else mapa.set(item.ordemId, [item]);
  }
  return mapa;
}

function pedidoDaOrdem(fator: FatorOrdem): MedidasEquivalentes {
  return { lt: fator.assadeiras, cx: fator.caixas, un: fator.unidades };
}

function ateAgora(item: LancamentoNormalizado, hoje: string, minutos: number): boolean {
  if (item.dataCivil < hoje) return true;
  if (item.dataCivil > hoje) return false;
  return item.minutos <= minutos;
}
