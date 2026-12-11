import type { FuroRendimento } from '@/domain/evolucao-producao/furo-rendimento';
import type { MedidasEquivalentes, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatarInteiro, siglaMedida } from './evolucao-format';

export function ordenarFuros(furos: FuroRendimento[], unidade: UnidadePainel): FuroRendimento[] {
  return [...furos].sort((a, b) => comparar(a, b, unidade));
}

export function fraseFuro(furo: FuroRendimento, unidade: UnidadePainel): string {
  const sigla = siglaMedida(unidade);
  const principal = furo.semOrdem ? fraseSemOrdem(furo, unidade, sigla) : fraseOrdem(furo, unidade, sigla);
  return `${principal}${fraseIdade(furo.idadeDias)}${fraseFora(furo.fora)}`;
}

export function tamanhoFuro(furo: FuroRendimento, unidade: UnidadePainel): number {
  if (furo.semOrdem) return lerEtapa(furo.embaladoPaes, furo.medidas.embalado, unidade);
  const boleado = lerEtapa(furo.boleadoPaes, furo.medidas.boleado, unidade);
  const assado = lerEtapa(furo.assadoPaes, furo.medidas.assado, unidade);
  const embalado = lerEtapa(furo.embaladoPaes, furo.medidas.embalado, unidade);
  const semForno = furo.assadoPaes == null || furo.assadoPaes === 0 ? Math.max(boleado, embalado) : 0;
  return Math.max(saldo(furo, unidade), semForno, Math.max(0, embalado - assado));
}

function comparar(a: FuroRendimento, b: FuroRendimento, unidade: UnidadePainel): number {
  const tamanho = tamanhoFuro(b, unidade) - tamanhoFuro(a, unidade);
  if (tamanho !== 0) return tamanho;
  return (b.idadeDias ?? -1) - (a.idadeDias ?? -1);
}

function fraseOrdem(furo: FuroRendimento, unidade: UnidadePainel, sigla: string): string {
  const boleado = numero(furo.boleadoPaes, furo.medidas.boleado, unidade);
  const assado = numero(furo.assadoPaes, furo.medidas.assado, unidade);
  const embalado = numero(furo.embaladoPaes, furo.medidas.embalado, unidade);
  return `Boleou ${boleado}, assou ${assado}, embalou ${embalado} ${sigla}.`;
}

function fraseSemOrdem(furo: FuroRendimento, unidade: UnidadePainel, sigla: string): string {
  const embalado = numero(furo.embaladoPaes, furo.medidas.embalado, unidade);
  return `Embalou ${embalado} ${sigla} sem ordem.`;
}

function numero(paes: number | null, medidas: MedidasEquivalentes, unidade: UnidadePainel): string {
  if (paes == null) return '—';
  return formatarInteiro(Math.round(medidas[unidade]));
}

function fraseIdade(dias: number | null): string {
  if (dias == null) return '';
  if (dias <= 0) return ' Hoje.';
  if (dias === 1) return ' Há 1 dia.';
  return ` Há ${formatarInteiro(dias)} dias.`;
}

function fraseFora(fora: string | null): string {
  if (!fora) return '';
  return ` ${fora.charAt(0).toUpperCase()}${fora.slice(1)}.`;
}

function lerEtapa(paes: number | null, medidas: MedidasEquivalentes, unidade: UnidadePainel): number {
  if (paes == null) return 0;
  return Math.round(medidas[unidade]);
}

function saldo(furo: FuroRendimento, unidade: UnidadePainel): number {
  if (unidade === 'un') return Math.round(furo.semConciliacaoPaes);
  const base = baseDoFuro(furo);
  if (!base || base.un <= 0) return 0;
  return Math.round(furo.semConciliacaoPaes * (base[unidade] / base.un));
}

function baseDoFuro(furo: FuroRendimento): MedidasEquivalentes | null {
  if (furo.medidas.boleado.un > 0) return furo.medidas.boleado;
  if (furo.medidas.assado.un > 0) return furo.medidas.assado;
  if (furo.medidas.embalado.un > 0) return furo.medidas.embalado;
  return null;
}
