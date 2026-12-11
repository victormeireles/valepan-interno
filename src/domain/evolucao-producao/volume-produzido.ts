import { formatWeekdayDayMonthBr } from '@/lib/utils/date-utils';
import { EmbalagemOrigemAgregador } from './embalagem-origem';
import { EvolucaoSemana } from './evolucao-calendario';
import { EvolucaoPeriodo, rotuloRecorte } from './evolucao-periodo';
import { MEDIDAS_ZERADAS, somarMedidas } from './medida-equivalente';
import { arredondarPct, dimensoesZeradas, somarDimensoes } from './evolucao-numeros';
import type {
  CartaoVolume,
  DimensoesNativas,
  EtapaEvolucao,
  LancamentoNormalizado,
  OrigemEmbalagem,
  PontoDia,
  PontoSemana,
  RecorteEvolucao,
} from './evolucao-tipos';

const ROTULOS: Record<EtapaEvolucao, string> = {
  boleado: 'Boleados',
  assado: 'Assados',
  embalado: 'Embalados',
};

const ETAPAS: EtapaEvolucao[] = ['boleado', 'assado', 'embalado'];

type SomaEtapa = {
  paes: number;
  fora: DimensoesNativas;
  detalhe: DimensoesNativas;
  medidas: ReturnType<typeof somarMedidas>;
};

export class VolumeProduzidoAgregador {
  private readonly periodo = new EvolucaoPeriodo();
  private readonly embalagem = new EmbalagemOrigemAgregador();
  private readonly semana = new EvolucaoSemana();

  cartoes(
    lancamentos: LancamentoNormalizado[],
    atual: RecorteEvolucao,
    anterior: RecorteEvolucao,
  ): CartaoVolume[] {
    const atuais = lancamentos.filter((item) => this.periodo.contem(atual, item.dataCivil, item.minutos));
    const anteriores = lancamentos.filter((item) =>
      this.periodo.contem(anterior, item.dataCivil, item.minutos),
    );
    return ETAPAS.map((etapa) => this.cartao(etapa, atuais, anteriores));
  }

  grafico(
    lancamentos: LancamentoNormalizado[],
    hoje: string,
  ): { semanas: PontoSemana[]; dias: Record<string, PontoDia[]> } {
    const porDia = agruparPorDia(lancamentos, hoje);
    const calendario = this.semana.ultimas(hoje);
    const dias: Record<string, PontoDia[]> = {};
    for (const semana of calendario) {
      dias[semana.inicio] = this.semana.dias(semana.inicio).map((data) => this.pontoDia(porDia, data, hoje));
    }
    return {
      semanas: calendario.map((semana) => this.pontoSemana(porDia, semana, hoje)),
      dias,
    };
  }

  embalagemDoRecorte(lancamentos: LancamentoNormalizado[], recorte: RecorteEvolucao): OrigemEmbalagem {
    return this.embalagem.agregar(lancamentos, recorte);
  }

  embalagemPorDia(lancamentos: LancamentoNormalizado[]): Record<string, OrigemEmbalagem> {
    return this.embalagem.porDia(lancamentos);
  }

  private cartao(
    etapa: EtapaEvolucao,
    atuais: LancamentoNormalizado[],
    anteriores: LancamentoNormalizado[],
  ): CartaoVolume {
    const atual = somarEtapa(atuais, etapa);
    const anterior = somarEtapa(anteriores, etapa);
    const semBase = anterior.paes <= 0;
    return {
      etapa,
      rotulo: ROTULOS[etapa],
      atualPaes: atual.paes,
      anteriorPaes: anterior.paes,
      diferencaPaes: atual.paes - anterior.paes,
      variacaoPct: semBase ? null : arredondarPct(((atual.paes - anterior.paes) / anterior.paes) * 100),
      semBase,
      foraAtual: atual.fora,
      detalheAtual: atual.detalhe,
      detalheAnterior: anterior.detalhe,
      medidasAtual: atual.medidas,
      medidasAnterior: anterior.medidas,
    };
  }

  private pontoSemana(
    porDia: Map<string, LancamentoNormalizado[]>,
    semana: { inicio: string; fim: string; parcial: boolean },
    hoje: string,
  ): PontoSemana {
    const itens = this.semana
      .dias(semana.inicio)
      .filter((data) => data <= hoje)
      .flatMap((data) => porDia.get(data) ?? []);
    return {
      inicio: semana.inicio,
      fim: semana.fim,
      rotulo: rotuloRecorte({ inicio: semana.inicio, fim: semana.fim, corteMinutos: null }),
      parcial: semana.parcial,
      ...somas(itens),
    };
  }

  private pontoDia(porDia: Map<string, LancamentoNormalizado[]>, data: string, hoje: string): PontoDia {
    const futuro = data > hoje;
    return {
      data,
      rotulo: formatWeekdayDayMonthBr(data),
      parcial: data === hoje,
      futuro,
      ...somas(futuro ? [] : (porDia.get(data) ?? [])),
    };
  }
}

function agruparPorDia(lancamentos: LancamentoNormalizado[], hoje: string): Map<string, LancamentoNormalizado[]> {
  const porDia = new Map<string, LancamentoNormalizado[]>();
  for (const item of lancamentos) {
    if (item.dataCivil > hoje) continue;
    const lista = porDia.get(item.dataCivil);
    if (lista) lista.push(item);
    else porDia.set(item.dataCivil, [item]);
  }
  return porDia;
}

function somarEtapa(itens: LancamentoNormalizado[], etapa: EtapaEvolucao): SomaEtapa {
  return itens.filter((item) => item.etapa === etapa).reduce<SomaEtapa>(
    (acc, item) => ({
      paes: acc.paes + item.paes,
      fora: somarDimensoes(acc.fora, item.fora),
      detalhe: somarDimensoes(acc.detalhe, somarDimensoes(item.contado, item.fora)),
      medidas: somarMedidas(acc.medidas, item.medidas),
    }),
    { paes: 0, fora: dimensoesZeradas(), detalhe: dimensoesZeradas(), medidas: { ...MEDIDAS_ZERADAS } },
  );
}

function somas(itens: LancamentoNormalizado[]) {
  return {
    boleado: contagem(itens, 'boleado'),
    assado: contagem(itens, 'assado'),
    embalado: contagem(itens, 'embalado'),
  };
}

function contagem(itens: LancamentoNormalizado[], etapa: EtapaEvolucao) {
  return somarEtapa(itens, etapa).medidas;
}
