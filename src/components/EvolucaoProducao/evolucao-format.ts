import type { MedidasEquivalentes, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import type { LeituraVolume } from './evolucao-url';
import { formatarInteiro, formatarPct } from '@/domain/evolucao-producao/evolucao-numeros';

export { formatarInteiro, formatarPct };

export function lerMedida(medidas: MedidasEquivalentes, unidade: UnidadePainel): number {
  return Math.round(medidas[unidade]);
}

export function siglaLeitura(unidade: UnidadePainel, leitura: LeituraVolume): string {
  const sigla = siglaMedida(unidade);
  return leitura === 'media' ? `${sigla}/dia` : sigla;
}

export function siglaMedida(unidade: UnidadePainel): 'LT' | 'CX' | 'UN' {
  if (unidade === 'cx') return 'CX';
  if (unidade === 'un') return 'UN';
  return 'LT';
}

export function rotuloEixoMedida(unidade: UnidadePainel): string {
  if (unidade === 'cx') return 'caixas';
  if (unidade === 'un') return 'unidades';
  return 'latas';
}
