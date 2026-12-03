import type { CortesClima } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';

export type TrioClima =
  | { tipo: 'limpar' }
  | { tipo: 'salvar'; tempMin: number; tempMax: number; chuvaMm: number }
  | { tipo: 'erro'; mensagem: string };

export type CortesLidos =
  | { ok: true; cortes: CortesClima }
  | { ok: false; mensagem: string };

export class ControleMofoNumeroCampo {
  ler(texto: string): number | null {
    const limpo = texto.trim().replace(/\s/g, '').replace(',', '.');
    if (!limpo) return null;
    const valor = Number(limpo);
    return Number.isFinite(valor) ? valor : null;
  }

  exibir(valor: number): string {
    return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(valor);
  }

  lerTrio(minima: string, maxima: string, milimetros: string): TrioClima {
    const campos = [minima, maxima, milimetros].map((valor) => valor.trim());
    if (campos.every((valor) => valor === '')) return { tipo: 'limpar' };
    const numeros = campos.map((valor) => this.ler(valor));
    if (numeros.some((valor) => valor == null)) {
      return { tipo: 'erro', mensagem: 'Informe mínima, máxima e milímetros.' };
    }
    const [tempMin, tempMax, chuvaMm] = numeros as [number, number, number];
    if (tempMin > tempMax) return { tipo: 'erro', mensagem: 'A mínima não pode passar da máxima.' };
    if (chuvaMm < 0) return { tipo: 'erro', mensagem: 'A chuva não pode ser negativa.' };
    return { tipo: 'salvar', tempMin, tempMax, chuvaMm };
  }

  lerCortes(moderada: string, forte: string, calor: string): CortesLidos {
    const moderadaMm = this.ler(moderada);
    const forteMm = this.ler(forte);
    const calorC = this.ler(calor);
    if (moderadaMm == null || forteMm == null || calorC == null) {
      return { ok: false, mensagem: 'Informe os três cortes.' };
    }
    if (moderadaMm < 0 || forteMm < 0) {
      return { ok: false, mensagem: 'Os milímetros não podem ser negativos.' };
    }
    if (forteMm < moderadaMm) {
      return { ok: false, mensagem: 'O corte forte precisa ser maior ou igual ao moderado.' };
    }
    return { ok: true, cortes: { moderadaMm, forteMm, calorC } };
  }
}

export const controleMofoNumero = new ControleMofoNumeroCampo();
