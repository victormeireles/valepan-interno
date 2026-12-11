import { CoberturaPedido } from './cobertura-pedido';
import { lancamentoPassaFiltro } from './evolucao-filtro';
import { LancamentoNormalizador } from './lancamento-normalizador';
import { RendimentoOrigem } from './rendimento-origem';
import { VolumeProduzidoAgregador } from './volume-produzido';
import type { ComparacaoPeriodo } from './evolucao-periodo';
import type {
  BlocoRendimento,
  EvolucaoPainel,
  FiltroEvolucao,
  LancamentoBruto,
  LancamentoNormalizado,
  OpcaoFiltro,
  OrdemContexto,
  PerdaBruta,
  RecorteEvolucao,
  VolumeDasOrdens,
} from './evolucao-tipos';

const AVISO_HORARIO =
  'Os horários são de lançamento: o sistema grava a hora em que o lote foi salvo, não a hora em que a etapa rodou. Este painel não promete precisão por hora.';

const AVISO_SKU =
  'Fermentação e forno seguem o produto da ordem. Embalagem segue o produto do lançamento. Não há massa base separada para tratar os dois como o mesmo SKU.';

export class EvolucaoPainelMontador {
  private readonly normalizador = new LancamentoNormalizador();
  private readonly pedido = new CoberturaPedido();
  private readonly volume = new VolumeProduzidoAgregador();
  private readonly rendimento = new RendimentoOrigem();

  montar(input: {
    lancamentos: LancamentoBruto[];
    perdas: PerdaBruta[];
    ordens: OrdemContexto[];
    comparacao: ComparacaoPeriodo;
    hoje: string;
    agoraMinutos: number;
    filtro: FiltroEvolucao;
    familias: { id: string; nome: string }[];
    produtos: OpcaoFiltro[];
    acompanhadaAte: string;
    comRendimento?: boolean;
  }): EvolucaoPainel {
    const normalizados = this.normalizador.normalizar(input.lancamentos);
    const filtrados = normalizados.filter((item) => lancamentoPassaFiltro(item, input.filtro));
    const grafico = this.volume.grafico(filtrados, input.hoje);
    return {
      inicio: input.comparacao.atual.inicio,
      fim: input.comparacao.atual.fim,
      inicioAnterior: input.comparacao.anterior.inicio,
      fimAnterior: input.comparacao.anterior.fim,
      avisoHorario: AVISO_HORARIO,
      avisoSku: input.filtro.produtoId ? AVISO_SKU : null,
      pedido: this.cobertura(input, normalizados, input.comparacao.atual),
      pedidoAnterior: this.cobertura(input, normalizados, input.comparacao.anterior),
      pedidoPorDia: this.pedido.porDia({
        ordens: input.ordens,
        lancamentos: normalizados,
        filtro: input.filtro,
        hoje: input.hoje,
        agoraMinutos: input.agoraMinutos,
      }),
      rotuloAtual: input.comparacao.rotuloAtual,
      rotuloAnterior: input.comparacao.rotuloAnterior,
      avisoRecorte: input.comparacao.aviso,
      acompanhadaAte: input.acompanhadaAte,
      familias: input.familias,
      produtos: input.produtos,
      volume: {
        cartoes: this.volume.cartoes(filtrados, input.comparacao.atual, input.comparacao.anterior),
        semanas: grafico.semanas,
        dias: grafico.dias,
        embalagem: this.volume.embalagemDoRecorte(filtrados, input.comparacao.atual),
        embalagemPorDia: this.volume.embalagemPorDia(filtrados),
      },
      rendimento: this.blocoRendimento(input, normalizados),
    };
  }

  montarFuros(input: {
    lancamentos: LancamentoBruto[];
    perdas: PerdaBruta[];
    ordens: OrdemContexto[];
    comparacao: ComparacaoPeriodo;
    hoje: string;
    agoraMinutos: number;
    filtro: FiltroEvolucao;
    acompanhadaAte: string;
  }): BlocoRendimento {
    return this.rendimentoDe(input, this.normalizador.normalizar(input.lancamentos));
  }

  private blocoRendimento(
    input: {
      perdas: PerdaBruta[];
      ordens: OrdemContexto[];
      comparacao: ComparacaoPeriodo;
      hoje: string;
      agoraMinutos: number;
      filtro: FiltroEvolucao;
      acompanhadaAte: string;
      comRendimento?: boolean;
    },
    lancamentos: LancamentoNormalizado[],
  ) {
    if (input.comRendimento === false) return null;
    return this.rendimentoDe(input, lancamentos);
  }

  private rendimentoDe(
    input: {
      perdas: PerdaBruta[];
      ordens: OrdemContexto[];
      comparacao: ComparacaoPeriodo;
      hoje: string;
      agoraMinutos: number;
      filtro: FiltroEvolucao;
      acompanhadaAte: string;
    },
    lancamentos: LancamentoNormalizado[],
  ): BlocoRendimento {
    return this.rendimento.comparar({
      lancamentos,
      perdas: input.perdas,
      ordens: input.ordens,
      atual: input.comparacao.atual,
      anterior: input.comparacao.anterior,
      hoje: input.hoje,
      agoraMinutos: input.agoraMinutos,
      filtro: input.filtro,
      rotuloAtual: input.comparacao.rotuloAtual,
      acompanhadaAte: input.acompanhadaAte,
    });
  }

  private cobertura(
    input: {
      ordens: OrdemContexto[];
      filtro: FiltroEvolucao;
      hoje: string;
      agoraMinutos: number;
    },
    lancamentos: LancamentoNormalizado[],
    recorte: RecorteEvolucao,
  ): VolumeDasOrdens {
    return this.pedido.calcular({
      ordens: input.ordens,
      lancamentos,
      recorte,
      filtro: input.filtro,
      hoje: input.hoje,
      agoraMinutos: input.agoraMinutos,
    });
  }
}
