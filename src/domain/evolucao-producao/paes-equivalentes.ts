import type { FatorOrdem, LancamentoBruto } from './evolucao-tipos';
import { dimensoesZeradas } from './evolucao-numeros';
import type { DimensoesNativas } from './evolucao-tipos';

export type ConversaoPaes = {
  paes: number;
  fora: DimensoesNativas;
  contado: DimensoesNativas;
};

/**
 * Converte pelo fator gravado na ordem.
 * Caixas e pacotes do mesmo lançamento são somados (sobras).
 * Unidades no mesmo registro de caixa/pacote não entram de novo.
 * O cadastro atual do produto não é usado.
 */
export class PaesEquivalentes {
  converter(bruto: LancamentoBruto): ConversaoPaes {
    if (bruto.etapa === 'embalado') return this.embalagem(bruto);
    return this.massa(bruto);
  }

  private massa(bruto: LancamentoBruto): ConversaoPaes {
    const fora = dimensoesZeradas();
    const contado = dimensoesZeradas();
    if (bruto.latas > 0) return this.latas(bruto, fora, contado);
    if (bruto.unidades > 0) {
      contado.unidades = bruto.unidades;
      return { paes: Math.round(bruto.unidades), fora, contado };
    }
    return { paes: 0, fora, contado };
  }

  private latas(
    bruto: LancamentoBruto,
    fora: DimensoesNativas,
    contado: DimensoesNativas,
  ): ConversaoPaes {
    const fator = paesPorLata(bruto.fator);
    if (fator == null) {
      fora.latas = bruto.latas;
      return { paes: 0, fora, contado };
    }
    contado.latas = bruto.latas;
    return { paes: Math.round(bruto.latas * fator), fora, contado };
  }

  private embalagem(bruto: LancamentoBruto): ConversaoPaes {
    const fora = dimensoesZeradas();
    const contado = dimensoesZeradas();
    const temCaixaOuPacote = bruto.caixas > 0 || bruto.pacotes > 0;
    let paes = 0;
    paes += this.somarCaixas(bruto, fora, contado);
    paes += this.somarPacotes(bruto, fora, contado);
    paes += this.somarUnidadesOuKg(bruto, temCaixaOuPacote, fora, contado);
    return { paes: Math.round(paes), fora, contado };
  }

  private somarCaixas(
    bruto: LancamentoBruto,
    fora: DimensoesNativas,
    contado: DimensoesNativas,
  ): number {
    if (bruto.caixas <= 0) return 0;
    const fator = paesPorCaixa(bruto);
    if (fator == null) {
      fora.caixas = bruto.caixas;
      return 0;
    }
    contado.caixas = bruto.caixas;
    return bruto.caixas * fator;
  }

  private somarPacotes(
    bruto: LancamentoBruto,
    fora: DimensoesNativas,
    contado: DimensoesNativas,
  ): number {
    if (bruto.pacotes <= 0) return 0;
    const fator = paesPorPacote(bruto);
    if (fator == null) {
      fora.pacotes = bruto.pacotes;
      return 0;
    }
    contado.pacotes = bruto.pacotes;
    return bruto.pacotes * fator;
  }

  private somarUnidadesOuKg(
    bruto: LancamentoBruto,
    temCaixaOuPacote: boolean,
    fora: DimensoesNativas,
    contado: DimensoesNativas,
  ): number {
    if (temCaixaOuPacote) {
      if (bruto.kg > 0) fora.kg = bruto.kg;
      return 0;
    }
    if (bruto.unidades > 0) {
      contado.unidades = bruto.unidades;
      return bruto.unidades;
    }
    if (bruto.kg > 0) fora.kg = bruto.kg;
    return 0;
  }
}

function paesPorLata(fator: FatorOrdem | null): number | null {
  if (!fator || fator.assadeiras <= 0 || fator.unidades <= 0) return null;
  return fator.unidades / fator.assadeiras;
}

function paesPorCaixa(bruto: LancamentoBruto): number | null {
  if (!bruto.mesmoProdutoDaOrdem || !bruto.fator) return null;
  if (bruto.fator.caixas <= 0 || bruto.fator.unidades <= 0) return null;
  return bruto.fator.unidades / bruto.fator.caixas;
}

function paesPorPacote(bruto: LancamentoBruto): number | null {
  if (!bruto.mesmoProdutoDaOrdem || !bruto.fator) return null;
  if (bruto.fator.pacotes <= 0 || bruto.fator.unidades <= 0) return null;
  return bruto.fator.unidades / bruto.fator.pacotes;
}
