import type { ProducaoPerdaEtapa } from './producao-perda-types';

const PADRAO_LATAS = /^\d+$/;
const PADRAO_KG = /^\d+(\.\d{1,3})?$/;

const formatadorKg = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 3,
});

const formatadorLatas = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
});

const formatadorCampoKg = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 3,
  useGrouping: false,
});

const formatadorCampoLatas = new Intl.NumberFormat('pt-BR', {
  maximumFractionDigits: 0,
  useGrouping: false,
});

export class ProducaoPerdaQuantidade {
  ler(etapa: ProducaoPerdaEtapa, texto: string): number | null {
    return this.usaKg(etapa) ? this.lerKg(texto) : this.lerLatas(texto);
  }

  formatar(etapa: ProducaoPerdaEtapa, quantidade: number): string {
    if (this.usaKg(etapa)) {
      return `${formatadorKg.format(quantidade)} kg`;
    }
    return `${formatadorLatas.format(quantidade)} LT`;
  }

  textoCampo(etapa: ProducaoPerdaEtapa, quantidade: number): string {
    if (this.usaKg(etapa)) {
      return formatadorCampoKg.format(quantidade);
    }
    return formatadorCampoLatas.format(quantidade);
  }

  private usaKg(etapa: ProducaoPerdaEtapa): boolean {
    return etapa === 'embalagem';
  }

  private lerKg(texto: string): number | null {
    const normalizado = texto.trim().replace(',', '.');
    if (!PADRAO_KG.test(normalizado)) {
      return null;
    }
    const valor = Number(normalizado);
    return Number.isFinite(valor) && valor > 0 ? valor : null;
  }

  private lerLatas(texto: string): number | null {
    const limpo = texto.trim();
    if (!PADRAO_LATAS.test(limpo)) {
      return null;
    }
    const valor = Number(limpo);
    return Number.isSafeInteger(valor) && valor >= 1 ? valor : null;
  }
}

const calculadoraQuantidade = new ProducaoPerdaQuantidade();

export function parseQuantidade(etapa: ProducaoPerdaEtapa, texto: string): number | null {
  return calculadoraQuantidade.ler(etapa, texto);
}

export function formatarQuantidade(etapa: ProducaoPerdaEtapa, quantidade: number): string {
  return calculadoraQuantidade.formatar(etapa, quantidade);
}

export function textoCampoQuantidade(etapa: ProducaoPerdaEtapa, quantidade: number): string {
  return calculadoraQuantidade.textoCampo(etapa, quantidade);
}
