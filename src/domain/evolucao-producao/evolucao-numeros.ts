import type { DimensoesNativas } from './evolucao-tipos';
import { DIMENSOES_ZERADAS } from './evolucao-tipos';

const INTEIRO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const DECIMAL = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
const KG = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

export function somarDimensoes(a: DimensoesNativas, b: DimensoesNativas): DimensoesNativas {
  return {
    latas: a.latas + b.latas,
    caixas: a.caixas + b.caixas,
    pacotes: a.pacotes + b.pacotes,
    unidades: a.unidades + b.unidades,
    kg: a.kg + b.kg,
  };
}

export function dimensoesZeradas(): DimensoesNativas {
  return { ...DIMENSOES_ZERADAS };
}

export function temDimensao(d: DimensoesNativas): boolean {
  return d.latas > 0 || d.caixas > 0 || d.pacotes > 0 || d.unidades > 0 || d.kg > 0;
}

export function formatarInteiro(valor: number): string {
  return INTEIRO.format(Math.round(valor));
}

export function formatarPct(valor: number): string {
  return `${DECIMAL.format(valor)}%`;
}

export function descreverDimensoes(d: DimensoesNativas): string {
  const partes: string[] = [];
  if (d.latas > 0) partes.push(`${formatarInteiro(d.latas)} LT`);
  if (d.caixas > 0) partes.push(`${formatarInteiro(d.caixas)} CX`);
  if (d.pacotes > 0) partes.push(`${formatarInteiro(d.pacotes)} PCT`);
  if (d.unidades > 0) partes.push(`${formatarInteiro(d.unidades)} UN`);
  if (d.kg > 0) partes.push(`${KG.format(d.kg)} kg`);
  return partes.join(' · ');
}

export function arredondarPct(valor: number): number {
  return Math.round(valor * 10) / 10;
}
