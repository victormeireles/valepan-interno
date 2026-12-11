import type { PontoSemana, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatarInteiro, rotuloEixoMedida } from './evolucao-format';
import type { ValoresSemana } from './evolucao-grafico-leitura';
import type { LeituraVolume } from './evolucao-url';

export function rotuloGrafico(
  semana: PontoSemana | null,
  valores: ValoresSemana | null,
  unidade: UnidadePainel,
  leitura: LeituraVolume,
  sigla: string,
): string {
  const eixo = nomeEixo(unidade, leitura);
  if (!semana || !valores) return `Volume semanal em ${eixo}.`;
  return `Volume semanal em ${eixo}. Semana ${rotuloSemana(semana, valores, sigla)}.`;
}

export function rotuloSemana(semana: PontoSemana, valores: ValoresSemana | undefined, sigla: string): string {
  const lido = valores ?? { boleado: 0, assado: 0, embalado: 0 };
  const parcial = semana.parcial ? ', parcial' : '';
  return `${semana.rotulo}, boleados ${formatarInteiro(lido.boleado)} ${sigla}, assados ${formatarInteiro(lido.assado)} ${sigla}, embalados ${formatarInteiro(lido.embalado)} ${sigla}${parcial}`;
}

export function nomeEixo(unidade: UnidadePainel, leitura: LeituraVolume): string {
  const base = rotuloEixoMedida(unidade);
  return leitura === 'media' ? `${base}/dia` : base;
}
