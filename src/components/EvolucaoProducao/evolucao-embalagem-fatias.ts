import { MEDIDAS_ZERADAS } from '@/domain/evolucao-producao/medida-equivalente';
import type { FatiaEmbalagem, OrigemEmbalagem, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';

export type FatiaVisivel = { rotulo: string; cor: string; valor: number };

const FATIAS: { chave: keyof OrigemEmbalagem; rotulo: string; cor: string; sempre: boolean }[] = [
  { chave: 'plano', rotulo: 'OP do dia', cor: '#d97706', sempre: true },
  { chave: 'recuperacao', rotulo: 'OP anterior', cor: '#3F0313', sempre: true },
  { chave: 'semIdentificacao', rotulo: 'Sem OP', cor: '#a8a29e', sempre: true },
  { chave: 'posterior', rotulo: 'OP posterior', cor: '#047857', sempre: false },
];

export function origemEmbalagemVazia(): OrigemEmbalagem {
  return {
    plano: fatiaZerada(),
    recuperacao: fatiaZerada(),
    semIdentificacao: fatiaZerada(),
    posterior: fatiaZerada(),
  };
}

function fatiaZerada(): FatiaEmbalagem {
  return {
    paes: 0,
    latas: 0,
    caixas: 0,
    pacotes: 0,
    unidades: 0,
    kg: 0,
    medidas: { ...MEDIDAS_ZERADAS },
  };
}

export function fatiasEmbalagem(origem: OrigemEmbalagem, unidade: UnidadePainel): FatiaVisivel[] {
  return FATIAS.filter((fatia) => fatia.sempre || temVolume(origem[fatia.chave])).map((fatia) => ({
    rotulo: fatia.rotulo,
    cor: fatia.cor,
    valor: Math.round(origem[fatia.chave].medidas[unidade]),
  }));
}

export function totalEmbalagem(fatias: FatiaVisivel[]): number {
  return fatias.reduce((soma, fatia) => soma + fatia.valor, 0);
}

function temVolume(fatia: FatiaEmbalagem): boolean {
  return fatia.paes > 0 || fatia.caixas > 0 || fatia.pacotes > 0 || fatia.unidades > 0 || fatia.kg > 0;
}
