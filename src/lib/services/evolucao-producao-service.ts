import { extrairFuros, type FuroRendimento } from '@/domain/evolucao-producao/furo-rendimento';
import { EvolucaoPainelMontador } from '@/domain/evolucao-producao/evolucao-painel-montador';
import { EvolucaoSemana } from '@/domain/evolucao-producao/evolucao-calendario';
import { EvolucaoPeriodo, type ComparacaoPeriodo } from '@/domain/evolucao-producao/evolucao-periodo';
import type { EvolucaoPainel, FiltroEvolucao } from '@/domain/evolucao-producao/evolucao-tipos';
import {
  addCalendarDaysISO,
  formatBrazilHourMinuteLabel,
  formatISODateBrNoYear,
  getBrazilCalendarDateTimeFromInstant,
} from '@/lib/utils/date-utils';
import { EvolucaoProducaoLeitura } from './evolucao-producao-leitura';

export type EvolucaoConsulta = {
  inicio: string | null;
  fim: string | null;
  familiaId: string | null;
  produtoId: string | null;
  agora?: Date;
};

export class EvolucaoProducaoService {
  constructor(
    private readonly leitura = new EvolucaoProducaoLeitura(),
    private readonly periodo = new EvolucaoPeriodo(),
    private readonly montador = new EvolucaoPainelMontador(),
  ) {}

  async carregar(consulta: EvolucaoConsulta): Promise<EvolucaoPainel> {
    const entrada = await this.entrada(consulta, false);
    return this.montador.montar({ ...entrada, comRendimento: false });
  }

  async carregarFuros(consulta: EvolucaoConsulta): Promise<FuroRendimento[]> {
    return extrairFuros(this.montador.montarFuros(await this.entrada(consulta, true)).linhas);
  }

  private async entrada(consulta: EvolucaoConsulta, incluirPerdas: boolean) {
    const agora = consulta.agora ?? new Date();
    const comparacao = this.comparacao(consulta, agora);
    const civil = getBrazilCalendarDateTimeFromInstant(agora);
    const bruto = await this.leitura.carregar(limitesDe(comparacao, civil.dateISO), incluirPerdas);
    return {
      ...bruto,
      comparacao,
      hoje: civil.dateISO,
      agoraMinutos: civil.hour * 60 + civil.minute,
      filtro: filtroDe(consulta),
      acompanhadaAte: `${formatISODateBrNoYear(civil.dateISO)} ${formatBrazilHourMinuteLabel(agora)}`,
    };
  }

  private comparacao(consulta: EvolucaoConsulta, agora: Date) {
    if (!consulta.inicio && !consulta.fim) return this.periodo.compararMesAteOntem(agora);
    if (!consulta.inicio || !consulta.fim) {
      throw new Error('Período inválido: informe o início e o fim.');
    }
    return this.periodo.compararPersonalizado(consulta.inicio, consulta.fim, agora);
  }
}

function filtroDe(consulta: EvolucaoConsulta): FiltroEvolucao {
  return {
    familiaId: consulta.familiaId || null,
    produtoId: consulta.produtoId || null,
  };
}

export function consultaDaBusca(params: URLSearchParams): EvolucaoConsulta {
  return {
    inicio: params.get('inicio'),
    fim: params.get('fim'),
    familiaId: params.get('familiaId'),
    produtoId: params.get('produtoId'),
  };
}

function limitesDe(comparacao: ComparacaoPeriodo, hoje: string) {
  const inicioHistorico = new EvolucaoSemana().ultimas(hoje)[0].inicio;
  const desde = dataMaisAntiga(inicioHistorico, comparacao.atual.inicio, comparacao.anterior.inicio);
  return {
    desdeIso: `${desde}T00:00:00-03:00`,
    ateIso: `${addCalendarDaysISO(hoje, 1)}T00:00:00-03:00`,
    origemDesde: dataMaisAntiga(comparacao.atual.inicio, comparacao.anterior.inicio),
    origemAte: dataMaisRecente(comparacao.atual.fim, comparacao.anterior.fim, hoje),
  };
}

function dataMaisAntiga(...datas: string[]): string {
  return [...datas].sort()[0];
}

function dataMaisRecente(...datas: string[]): string {
  return [...datas].sort().at(-1) ?? datas[0];
}

export const evolucaoProducaoService = new EvolucaoProducaoService();
