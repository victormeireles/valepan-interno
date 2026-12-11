import type { PontoDia, PontoSemana, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import type { LeituraVolume } from './evolucao-url';

export type ValoresSemana = { boleado: number; assado: number; embalado: number };

export function valoresDaSemana(
  semana: PontoSemana,
  dias: PontoDia[] | undefined,
  unidade: UnidadePainel,
  leitura: LeituraVolume,
): ValoresSemana {
  const divisor = leitura === 'media' ? divisorDaSemana(dias) : 1;
  return {
    boleado: semana.boleado[unidade] / divisor,
    assado: semana.assado[unidade] / divisor,
    embalado: semana.embalado[unidade] / divisor,
  };
}

export function divisorDaSemana(dias: PontoDia[] | undefined): number {
  const corridos = dias?.filter((dia) => !dia.futuro).length ?? 0;
  return corridos > 0 ? corridos : 7;
}
