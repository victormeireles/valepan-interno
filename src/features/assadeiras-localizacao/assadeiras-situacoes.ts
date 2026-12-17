import type {
  AssadeiraLocalizacaoLinha,
  AssadeiraLocalizacaoPrazos,
} from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';

export type AssadeiraSituacao = {
  chave: 'aguardandoForno' | 'aguardandoEmbalagem' | 'livres';
  titulo: string;
  descricao: string;
  corClasse: string;
  /** Parte que já cumpriu o tempo de processo; livres não têm. */
  prontas?: {
    chave: 'prontasParaAssar' | 'prontasParaEmbalar';
    titulo: string;
    corEsperaClasse: string;
    prazo: (prazos: AssadeiraLocalizacaoPrazos) => string;
  };
};

export const ASSADEIRAS_SITUACOES: AssadeiraSituacao[] = [
  {
    chave: 'aguardandoForno',
    titulo: 'Falta assar',
    descricao: 'Produziu e ainda não assou',
    corClasse: 'bg-amber-500',
    prontas: {
      chave: 'prontasParaAssar',
      titulo: 'prontas para assar',
      corEsperaClasse: 'bg-amber-200',
      prazo: ({ fermentacaoMin }) => `Fermentação de ${fermentacaoMin} min`,
    },
  },
  {
    chave: 'aguardandoEmbalagem',
    titulo: 'Falta embalar',
    descricao: 'Assou e ainda não embalou',
    corClasse: 'bg-brand-vinho',
    prontas: {
      chave: 'prontasParaEmbalar',
      titulo: 'prontas para embalar',
      corEsperaClasse: 'bg-brand-vinho/35',
      prazo: ({ resfriamentoMin }) => `Resfriamento de ${resfriamentoMin} min`,
    },
  },
  {
    chave: 'livres',
    titulo: 'Livres',
    descricao: 'Prontas para usar',
    corClasse: 'bg-emerald-300',
  },
];

export function somarSituacao(
  linhas: AssadeiraLocalizacaoLinha[],
  chave: AssadeiraSituacao['chave'] | NonNullable<AssadeiraSituacao['prontas']>['chave'],
): number {
  return linhas.reduce((total, linha) => total + linha[chave], 0);
}

export function formatarAssadeiras(valor: number): string {
  return valor.toLocaleString('pt-BR');
}
