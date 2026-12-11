import { arredondarPct } from '@/domain/evolucao-producao/evolucao-numeros';
import type { MedidasEquivalentes, UnidadePainel, VolumeDasOrdens } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatarInteiro, formatarPct, lerMedida, siglaLeitura } from './evolucao-format';
import type { LeituraVolume } from './evolucao-url';

export type VariacaoFluxo = { tipo: 'sem-base'; texto: string } | { tipo: 'delta'; positiva: boolean; texto: string };

export type CartaoFluxoLeitura = {
  id: 'op' | 'boleado' | 'assado' | 'embalado';
  rotulo: string;
  numero: string;
  sigla: string;
  perda: string | null;
  perdaAlerta: boolean;
  falta: string | null;
  variacao: VariacaoFluxo;
  abertas: string | null;
};

const ETAPAS = [
  { id: 'boleado', rotulo: 'Boleados', base: 'pedido', perda: 'OP não produzida', falta: true },
  { id: 'assado', rotulo: 'Assados', base: 'boleado', perda: 'Perda forno', falta: false },
  { id: 'embalado', rotulo: 'Embalados', base: 'assado', perda: 'Perda embalagem', falta: false },
] as const;

export function lerFluxoCartoes(
  atual: VolumeDasOrdens,
  anterior: VolumeDasOrdens,
  unidade: UnidadePainel,
  leitura: LeituraVolume,
  diasAtual: number,
  diasAnterior: number,
): CartaoFluxoLeitura[] {
  const sigla = siglaLeitura(unidade, leitura);
  const atualLido = aplicarLeitura(atual, leitura, diasAtual);
  const anteriorLido = aplicarLeitura(anterior, leitura, diasAnterior);
  return [
    cartaoOp(atualLido, anteriorLido, unidade, sigla),
    ...ETAPAS.map((etapa) => cartaoEtapa(etapa, atualLido, anteriorLido, unidade, sigla)),
  ];
}

function aplicarLeitura(volume: VolumeDasOrdens, leitura: LeituraVolume, dias: number): VolumeDasOrdens {
  if (leitura === 'total') return volume;
  const divisor = dias > 0 ? dias : 1;
  return {
    ...volume,
    pedido: dividir(volume.pedido, divisor),
    boleado: dividir(volume.boleado, divisor),
    assado: dividir(volume.assado, divisor),
    embalado: dividir(volume.embalado, divisor),
  };
}

function dividir(medidas: MedidasEquivalentes, divisor: number): MedidasEquivalentes {
  return { lt: medidas.lt / divisor, cx: medidas.cx / divisor, un: medidas.un / divisor };
}

function cartaoOp(atual: VolumeDasOrdens, anterior: VolumeDasOrdens, unidade: UnidadePainel, sigla: string): CartaoFluxoLeitura {
  return {
    id: 'op',
    rotulo: 'OP',
    numero: formatarInteiro(lerMedida(atual.pedido, unidade)),
    sigla,
    perda: null,
    perdaAlerta: false,
    falta: null,
    variacao: variacao(lerMedida(atual.pedido, unidade), lerMedida(anterior.pedido, unidade), sigla),
    abertas: atual.abertas > 0 ? textoAbertas(atual.abertas) : null,
  };
}

function cartaoEtapa(
  etapa: (typeof ETAPAS)[number],
  atual: VolumeDasOrdens,
  anterior: VolumeDasOrdens,
  unidade: UnidadePainel,
  sigla: string,
): CartaoFluxoLeitura {
  const parte = lerMedida(medidasDa(atual, etapa.id), unidade);
  const base = lerMedida(medidasDa(atual, etapa.base), unidade);
  const perda = percentualPerda(parte, base);
  return {
    id: etapa.id,
    rotulo: etapa.rotulo,
    numero: formatarInteiro(parte),
    sigla,
    perda: perda == null ? null : `${etapa.perda}: ${formatarPct(perda)}`,
    perdaAlerta: perda != null && perda > 0,
    falta: etapa.falta && base > parte ? `falta ${formatarInteiro(base - parte)} ${sigla}` : null,
    variacao: variacao(parte, lerMedida(medidasDa(anterior, etapa.id), unidade), sigla),
    abertas: null,
  };
}

function percentualPerda(parte: number, base: number): number | null {
  if (base <= 0) return null;
  const realizado = arredondarPct((parte / base) * 100);
  return Math.max(0, arredondarPct(100 - realizado));
}

function medidasDa(volume: VolumeDasOrdens, campo: 'pedido' | 'boleado' | 'assado' | 'embalado'): MedidasEquivalentes {
  return volume[campo];
}

function variacao(atual: number, anterior: number, sigla: string): VariacaoFluxo {
  if (anterior <= 0) return { tipo: 'sem-base', texto: 'Variação sem base' };
  const delta = atual - anterior;
  const sinal = delta >= 0 ? '+' : '';
  const pct = formatarPct(arredondarPct((delta / anterior) * 100));
  return { tipo: 'delta', positiva: delta >= 0, texto: `${sinal}${pct} · ${sinal}${formatarInteiro(delta)} ${sigla}` };
}

function textoAbertas(quantidade: number): string {
  const ordem = quantidade === 1 ? '1 ordem em aberto' : `${quantidade} ordens em aberto`;
  return `${ordem} ainda em boleamento, fora desta conta.`;
}
