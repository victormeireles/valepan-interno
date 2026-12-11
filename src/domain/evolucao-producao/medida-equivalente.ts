import type { FatorOrdem, LancamentoBruto, MedidasEquivalentes } from './evolucao-tipos';

export type { MedidasEquivalentes };

export const MEDIDAS_ZERADAS: MedidasEquivalentes = { lt: 0, cx: 0, un: 0 };

export function somarMedidas(atual: MedidasEquivalentes, proxima: MedidasEquivalentes): MedidasEquivalentes {
  return {
    lt: atual.lt + proxima.lt,
    cx: atual.cx + proxima.cx,
    un: atual.un + proxima.un,
  };
}

export function medidasDoLancamento(bruto: LancamentoBruto, paes: number): MedidasEquivalentes {
  if (bruto.etapa === 'embalado') return medidasEmbalagem(bruto, paes);
  return medidasMassa(bruto, paes);
}

function medidasMassa(bruto: LancamentoBruto, paes: number): MedidasEquivalentes {
  const porLata = taxa(bruto.fator, 'assadeiras');
  const porCaixa = taxa(bruto.fator, 'caixas');
  const lt = bruto.latas > 0 ? bruto.latas : porLata ? bruto.unidades / porLata : 0;
  return { lt, cx: porCaixa ? paes / porCaixa : 0, un: paes };
}

function medidasEmbalagem(bruto: LancamentoBruto, paes: number): MedidasEquivalentes {
  const fator = bruto.mesmoProdutoDaOrdem ? bruto.fator : null;
  const porLata = taxa(fator, 'assadeiras');
  const porCaixa = taxa(fator, 'caixas');
  const porPacote = taxa(fator, 'pacotes');
  const pacotes = porCaixa && porPacote ? (bruto.pacotes * porPacote) / porCaixa : 0;
  const unidades = bruto.caixas <= 0 && bruto.pacotes <= 0 && porCaixa ? paes / porCaixa : 0;
  return { lt: porLata ? paes / porLata : 0, cx: bruto.caixas + pacotes + unidades, un: paes };
}

function taxa(fator: FatorOrdem | null, denominador: 'assadeiras' | 'caixas' | 'pacotes'): number | null {
  if (!fator || fator.unidades <= 0 || fator[denominador] <= 0) return null;
  return fator.unidades / fator[denominador];
}
