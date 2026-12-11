import { diasEntre } from './evolucao-calendario';
import { DescarteAtribuicao } from './descarte-atribuicao';
import { MEDIDAS_ZERADAS, somarMedidas } from './medida-equivalente';
import { descreverDimensoes, dimensoesZeradas, somarDimensoes, temDimensao } from './evolucao-numeros';
import { RendimentoFormula } from './rendimento-formula';
import { SaldoOrigem } from './saldo-origem';
import type { MedidasEquivalentes } from './medida-equivalente';
import type {
  LancamentoLinha,
  LancamentoNormalizado,
  LinhaRendimento,
  OrdemContexto,
  PerdaBruta,
} from './evolucao-tipos';

const SALDO = new SaldoOrigem();
const FORMULA = new RendimentoFormula();

export class RendimentoLinhas {
  private readonly descarte = new DescarteAtribuicao();

  montar(input: {
    lancamentos: LancamentoNormalizado[];
    perdas: PerdaBruta[];
    ordensAtribuicao: OrdemContexto[];
    ordens: OrdemContexto[];
    hoje: string;
  }): { linhas: LinhaRendimento[]; latasSemOrdem: number; kgSemOrdem: number } {
    const atribuido = this.descarte.atribuir(input.perdas, input.ordensAtribuicao);
    const porOrdem = agrupar(input.lancamentos);
    const vinculadas = input.ordens.flatMap((ordem) => {
      const lotes = porOrdem.get(ordem.id) ?? [];
      const descarteFermentacao = atribuido.fermentacaoPorOrdem.get(ordem.id) ?? 0;
      const descarteForno = atribuido.fornoPorOrdem.get(ordem.id) ?? 0;
      if (lotes.length === 0 && descarteFermentacao === 0 && descarteForno === 0) return [];
      return [this.linhaOrdem(ordem, lotes, descarteFermentacao, descarteForno, input.hoje)];
    });
    return {
      linhas: [...vinculadas, ...linhasSemOrdem(input.lancamentos)].sort(ordenar),
      latasSemOrdem: atribuido.latasSemOrdem,
      kgSemOrdem: atribuido.kgSemOrdem,
    };
  }

  private linhaOrdem(
    ordem: OrdemContexto,
    lancamentos: LancamentoNormalizado[],
    descarteFermentacao: number,
    descarteForno: number,
    hoje: string,
  ): LinhaRendimento {
    const boleado = somarPaes(lancamentos, 'boleado');
    const assado = somarPaes(lancamentos, 'assado');
    const embalado = somarPaes(lancamentos, 'embalado');
    const saldo = SALDO.classificar({
      boleado,
      assado,
      embalado,
      descarteFermentacao,
      descarteForno,
      fermentacaoFinalizada: ordem.fermentacaoFinalizada,
      fornoFinalizada: ordem.fornoFinalizada,
    });
    const fora = descreverFora(lancamentos);
    const taxa = FORMULA.taxa(embalado, boleado);
    const saldoAberto = saldo.aguardandoForno + saldo.aguardandoEmbalagem + saldo.semConciliacao;
    return {
      chave: ordem.id,
      ordemId: ordem.id,
      dataOrigem: ordem.data,
      ordemRotulo: ordem.rotulo,
      familiaOuSku: ordem.familiaNome || ordem.produtoNome,
      boleado,
      assado,
      embalado,
      aguardandoForno: saldo.aguardandoForno,
      aguardandoEmbalagem: saldo.aguardandoEmbalagem,
      descarte: saldo.descarte,
      semConciliacao: saldo.semConciliacao,
      idadeSaldoDias: saldoAberto > 0 ? Math.max(0, diasEntre(ordem.data, hoje)) : null,
      divergencia: taxa.divergencia,
      fora,
      lancamentos: lancamentos.map(descreverLancamento),
      medidas: {
        boleado: somarMedidasEtapa(lancamentos, 'boleado'),
        assado: somarMedidasEtapa(lancamentos, 'assado'),
        embalado: somarMedidasEtapa(lancamentos, 'embalado'),
      },
    };
  }
}

function linhasSemOrdem(lancamentos: LancamentoNormalizado[]): LinhaRendimento[] {
  return lancamentos
    .filter((item) => item.etapa === 'embalado' && !item.ordemId)
    .map((item) => ({
      chave: `sem-${item.id}`,
      ordemId: null,
      dataOrigem: item.dataCivil,
      ordemRotulo: 'Sem ordem',
      familiaOuSku: item.produtoNome,
      boleado: null,
      assado: null,
      embalado: item.paes,
      aguardandoForno: 0,
      aguardandoEmbalagem: 0,
      descarte: 0,
      semConciliacao: 0,
      idadeSaldoDias: null,
      divergencia: true,
      fora: descreverFora([item]),
      lancamentos: [descreverLancamento(item)],
      medidas: {
        boleado: { ...MEDIDAS_ZERADAS },
        assado: { ...MEDIDAS_ZERADAS },
        embalado: item.medidas,
      },
    }));
}

function agrupar(lancamentos: LancamentoNormalizado[]): Map<string, LancamentoNormalizado[]> {
  const mapa = new Map<string, LancamentoNormalizado[]>();
  for (const item of lancamentos) {
    if (!item.ordemId) continue;
    const lista = mapa.get(item.ordemId) ?? [];
    lista.push(item);
    mapa.set(item.ordemId, lista);
  }
  return mapa;
}

function somarPaes(lancamentos: LancamentoNormalizado[], etapa: LancamentoNormalizado['etapa']): number {
  return lancamentos.filter((item) => item.etapa === etapa).reduce((total, item) => total + item.paes, 0);
}

function somarMedidasEtapa(
  lancamentos: LancamentoNormalizado[],
  etapa: LancamentoNormalizado['etapa'],
): MedidasEquivalentes {
  return lancamentos
    .filter((item) => item.etapa === etapa)
    .reduce((total, item) => somarMedidas(total, item.medidas), { ...MEDIDAS_ZERADAS });
}

function descreverFora(lancamentos: LancamentoNormalizado[]): string | null {
  const fora = lancamentos.reduce((acc, item) => somarDimensoes(acc, item.fora), dimensoesZeradas());
  if (!temDimensao(fora)) return null;
  return `fora da comparação: ${descreverDimensoes(fora)}`;
}

function descreverLancamento(item: LancamentoNormalizado): LancamentoLinha {
  const fora = temDimensao(item.fora) ? descreverDimensoes(item.fora) : '';
  return {
    etapa: rotuloEtapa(item.etapa),
    quando: quandoDe(item),
    detalhe: fora,
    medidas: item.medidas,
  };
}

function rotuloEtapa(etapa: LancamentoNormalizado['etapa']): string {
  if (etapa === 'boleado') return 'Boleado';
  if (etapa === 'assado') return 'Assado';
  return 'Embalado';
}

function quandoDe(item: LancamentoNormalizado): string {
  const [, mes, dia] = item.dataCivil.split('-');
  const hora = Math.floor(item.minutos / 60);
  const minuto = String(item.minutos % 60).padStart(2, '0');
  return `${dia}/${mes} ${hora}h${minuto}`;
}

function ordenar(a: LinhaRendimento, b: LinhaRendimento): number {
  if (Boolean(a.ordemId) !== Boolean(b.ordemId)) return a.ordemId ? -1 : 1;
  return a.dataOrigem.localeCompare(b.dataOrigem) || a.ordemRotulo.localeCompare(b.ordemRotulo);
}
