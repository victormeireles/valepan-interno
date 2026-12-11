import { arredondarPct } from '@/domain/evolucao-producao/evolucao-numeros';
import type { CoberturaDoPedido, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatarInteiro, formatarPct, lerMedida, siglaMedida } from './evolucao-format';

export type LeituraGapDia =
  | { tipo: 'aberto' }
  | { tipo: 'fechado'; pedido: string; pct: string; falta: string | null };

export function leituraGapDia(
  gap: CoberturaDoPedido | undefined,
  unidade: UnidadePainel,
  futuro: boolean,
): LeituraGapDia | null {
  if (futuro || !gap || (gap.ordens === 0 && gap.abertas === 0)) return null;
  if (gap.abertas > 0) return { tipo: 'aberto' };
  const pedido = lerMedida(gap.pedido, unidade);
  const boleado = lerMedida(gap.boleado, unidade);
  if (pedido <= 0) return gap.abertas > 0 ? { tipo: 'aberto' } : null;
  const falta = pedido - boleado;
  const sigla = siglaMedida(unidade);
  const realizado = arredondarPct((boleado / pedido) * 100);
  return {
    tipo: 'fechado',
    pedido: `${formatarInteiro(pedido)} ${sigla}`,
    pct: formatarPct(Math.max(0, arredondarPct(100 - realizado))),
    falta: falta > 0 ? `${formatarInteiro(falta)} ${sigla}` : null,
  };
}

export function textoGapDia(leitura: LeituraGapDia | null): string {
  if (!leitura) return '';
  if (leitura.tipo === 'aberto') return 'ordens em aberto';
  const falta = leitura.falta ? `, falta ${leitura.falta}` : '';
  return `${leitura.pedido} pedidos, não produzida ${leitura.pct}${falta}`;
}
