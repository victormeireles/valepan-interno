import { arredondarPct } from './evolucao-numeros';

export type TaxaRendimento = {
  pct: number | null;
  semBase: boolean;
  divergencia: boolean;
};

export class RendimentoFormula {
  taxa(numerador: number | null, denominador: number | null): TaxaRendimento {
    if (denominador == null || denominador <= 0 || numerador == null) {
      return { pct: null, semBase: true, divergencia: false };
    }
    const pct = arredondarPct((numerador / denominador) * 100);
    return { pct, semBase: false, divergencia: pct > 100 };
  }

  descarte(descarte: number, denominador: number | null): number | null {
    if (denominador == null || denominador <= 0) return null;
    return arredondarPct((descarte / denominador) * 100);
  }
}
