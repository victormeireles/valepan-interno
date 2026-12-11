export type SaldosOrigem = {
  boleado: number;
  assado: number;
  embalado: number;
  aguardandoForno: number;
  aguardandoEmbalagem: number;
  descarte: number;
  semConciliacao: number;
};

/**
 * Aguardando só quando a etapa segue aberta.
 * Etapa encerrada sem perda registrada vai para sem conciliação, nunca para descarte.
 */
export class SaldoOrigem {
  classificar(input: {
    boleado: number;
    assado: number;
    embalado: number;
    descarteFermentacao: number;
    descarteForno: number;
    fermentacaoFinalizada: boolean;
    fornoFinalizada: boolean;
  }): SaldosOrigem {
    const gapForno = Math.max(0, input.boleado - input.assado - input.descarteFermentacao);
    const gapEmbalagem = Math.max(0, input.assado - input.embalado - input.descarteForno);
    const aguardandoForno = input.fermentacaoFinalizada ? 0 : gapForno;
    const semForno = input.fermentacaoFinalizada ? gapForno : 0;
    const aguardandoEmbalagem = input.fornoFinalizada ? 0 : gapEmbalagem;
    const semEmbalagem = input.fornoFinalizada ? gapEmbalagem : 0;
    return {
      boleado: input.boleado,
      assado: input.assado,
      embalado: input.embalado,
      aguardandoForno,
      aguardandoEmbalagem,
      descarte: input.descarteFermentacao + input.descarteForno,
      semConciliacao: semForno + semEmbalagem,
    };
  }
}
