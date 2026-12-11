import { EvolucaoPeriodo } from './evolucao-periodo';
import { lancamentoPassaFiltro, ordemPassaFiltro } from './evolucao-filtro';
import { arredondarPct } from './evolucao-numeros';
import { RendimentoFormula } from './rendimento-formula';
import { RendimentoLinhas } from './rendimento-linhas';
import type {
  BlocoRendimento,
  CartaoRendimento,
  FiltroEvolucao,
  LancamentoNormalizado,
  LinhaRendimento,
  OrdemContexto,
  PerdaBruta,
  RecorteEvolucao,
} from './evolucao-tipos';

const FORMULA = new RendimentoFormula();

type Totais = {
  boleado: number;
  assado: number;
  embalado: number;
  descarte: number;
  semConciliacao: number;
  semOrigem: number;
};

export class RendimentoOrigem {
  private readonly linhas = new RendimentoLinhas();
  private readonly periodo = new EvolucaoPeriodo();

  comparar(input: {
    lancamentos: LancamentoNormalizado[];
    perdas: PerdaBruta[];
    ordens: OrdemContexto[];
    atual: RecorteEvolucao;
    anterior: RecorteEvolucao;
    hoje: string;
    agoraMinutos: number;
    filtro: FiltroEvolucao;
    rotuloAtual: string;
    acompanhadaAte: string;
  }): BlocoRendimento {
    const atual = this.bloco(input, input.atual);
    const anterior = this.bloco(input, input.anterior);
    return {
      provisorio: true,
      coberturaPct: cobertura(atual.totais),
      anteriorCoberturaPct: cobertura(anterior.totais),
      descartePct: FORMULA.descarte(atual.totais.descarte, atual.totais.assado),
      latasDescarteSemOrdem: atual.latasSemOrdem,
      kgDescarteSemOrdem: atual.kgSemOrdem,
      embaladoSemOrigemPaes: atual.totais.semOrigem,
      avisoAcompanhamento: aviso(input.rotuloAtual, input.acompanhadaAte),
      cartoes: cartoes(atual.totais, anterior.totais),
      linhas: atual.linhas,
    };
  }

  private bloco(
    input: {
      lancamentos: LancamentoNormalizado[];
      perdas: PerdaBruta[];
      ordens: OrdemContexto[];
      hoje: string;
      agoraMinutos: number;
      filtro: FiltroEvolucao;
    },
    recorte: RecorteEvolucao,
  ): { linhas: LinhaRendimento[]; totais: Totais; latasSemOrdem: number; kgSemOrdem: number } {
    const ordens = input.ordens.filter(
      (ordem) => ordem.data >= recorte.inicio && ordem.data <= recorte.fim && ordemPassaFiltro(ordem, input.filtro),
    );
    const ids = new Set(ordens.map((ordem) => ordem.id));
    const vinculados = input.lancamentos.filter(
      (item) => item.ordemId != null && ids.has(item.ordemId) && ateAgora(item, input.hoje, input.agoraMinutos),
    );
    const soltos = input.lancamentos.filter(
      (item) =>
        item.etapa === 'embalado' &&
        !item.ordemId &&
        this.periodo.contem(recorte, item.dataCivil, item.minutos) &&
        lancamentoPassaFiltro(item, input.filtro),
    );
    const montadas = this.linhas.montar({
      lancamentos: [...vinculados, ...soltos],
      perdas: input.perdas.filter((perda) => perda.data >= recorte.inicio && perda.data <= recorte.fim),
      ordensAtribuicao: input.ordens,
      ordens,
      hoje: input.hoje,
    });
    return {
      linhas: montadas.linhas,
      totais: somar(montadas.linhas),
      latasSemOrdem: montadas.latasSemOrdem,
      kgSemOrdem: montadas.kgSemOrdem,
    };
  }
}

function ateAgora(item: LancamentoNormalizado, hoje: string, minutos: number): boolean {
  if (item.dataCivil < hoje) return true;
  if (item.dataCivil > hoje) return false;
  return item.minutos <= minutos;
}

function somar(linhas: LinhaRendimento[]): Totais {
  const vinculadas = linhas.filter((linha) => linha.ordemId);
  const semOrigem = linhas.filter((linha) => !linha.ordemId);
  return {
    boleado: vinculadas.reduce((total, linha) => total + (linha.boleado ?? 0), 0),
    assado: vinculadas.reduce((total, linha) => total + (linha.assado ?? 0), 0),
    embalado: vinculadas.reduce((total, linha) => total + (linha.embalado ?? 0), 0),
    descarte: vinculadas.reduce((total, linha) => total + linha.descarte, 0),
    semConciliacao: vinculadas.reduce((total, linha) => total + linha.semConciliacao, 0),
    semOrigem: semOrigem.reduce((total, linha) => total + (linha.embalado ?? 0), 0),
  };
}

function cobertura(totais: Totais): number | null {
  if (totais.boleado <= 0) return null;
  return arredondarPct(((totais.boleado - totais.semConciliacao) / totais.boleado) * 100);
}

function cartoes(atual: Totais, anterior: Totais): CartaoRendimento[] {
  return [
    cartao('boleado-assado', 'Boleado → assado', 'assados', 'boleados', atual.assado, atual.boleado, anterior.assado, anterior.boleado, atual.semOrigem, anterior.semOrigem),
    cartao('assado-embalado', 'Assado → embalado', 'embalados registrados', 'assados', atual.embalado, atual.assado, anterior.embalado, anterior.assado, atual.semOrigem, anterior.semOrigem),
    cartao('final', 'Rendimento final', 'embalados registrados', 'boleados', atual.embalado, atual.boleado, anterior.embalado, anterior.boleado, atual.semOrigem, anterior.semOrigem),
  ];
}

function cartao(
  id: CartaoRendimento['id'],
  rotulo: string,
  numeradorRotulo: string,
  denominadorRotulo: string,
  numerador: number,
  denominador: number,
  numeradorAnterior: number,
  denominadorAnterior: number,
  semOrigem: number,
  semOrigemAnterior: number,
): CartaoRendimento {
  const taxa = FORMULA.taxa(numerador, denominador);
  const anterior = FORMULA.taxa(numeradorAnterior, denominadorAnterior);
  return {
    id,
    rotulo,
    numeradorRotulo,
    denominadorRotulo,
    numerador: taxa.semBase ? null : numerador,
    denominador: taxa.semBase ? null : denominador,
    pct: taxa.pct,
    semBase: taxa.semBase,
    divergencia: taxa.divergencia || semOrigem > 0,
    anteriorPct: anterior.pct,
    anteriorSemBase: anterior.semBase,
    anteriorDivergencia: anterior.divergencia || semOrigemAnterior > 0,
  };
}

function aviso(rotuloAtual: string, acompanhadaAte: string): string {
  return `Produção iniciada em ${rotuloAtual}, acompanhada até ${acompanhadaAte}. O período recente é provisório: o recorte anterior teve mais tempo de acompanhamento.`;
}
