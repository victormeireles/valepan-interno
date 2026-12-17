export type AvaliacaoParaDecidir = {
  colaboradorId: string;
  data: string;
  bateu: boolean;
  /** Já existe falta ativa nesse dia. */
  lancada: boolean;
  /** Já batia ponto antes desse turno. Sem isso, o problema pode ser o cadastro no relógio. */
  jaBatiaPonto: boolean;
};

export type DecisaoFalta = 'lancar' | 'conferir' | 'nada';

/** Acima desta parte da equipe ausente, é feriado, parada ou relógio fora do ar. */
const AUSENCIA_COLETIVA = 1 / 3;

/** Separa a falta que pode ser lançada sozinha da que precisa de alguém olhando. */
export class PontoFaltaDecisao {
  decidir<T extends AvaliacaoParaDecidir>(avaliacoes: T[]): { item: T; decisao: DecisaoFalta }[] {
    const coletivas = this.datasColetivas(avaliacoes);
    return avaliacoes.map((item) => ({ item, decisao: this.decisao(item, coletivas) }));
  }

  private decisao(item: AvaliacaoParaDecidir, coletivas: Set<string>): DecisaoFalta {
    if (item.bateu || item.lancada) return 'nada';
    if (!item.jaBatiaPonto || coletivas.has(item.data)) return 'conferir';
    return 'lancar';
  }

  private datasColetivas(avaliacoes: AvaliacaoParaDecidir[]): Set<string> {
    const contagem = new Map<string, { total: number; ausentes: number }>();
    for (const item of avaliacoes) {
      if (!item.bateu && !item.jaBatiaPonto) continue;
      const dia = contagem.get(item.data) ?? { total: 0, ausentes: 0 };
      dia.total += 1;
      if (!item.bateu) dia.ausentes += 1;
      contagem.set(item.data, dia);
    }
    return new Set(
      [...contagem].filter(([, dia]) => dia.ausentes / dia.total > AUSENCIA_COLETIVA).map(([data]) => data),
    );
  }
}
