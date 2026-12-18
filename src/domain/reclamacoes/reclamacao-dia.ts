import type { ChuvaRotulo } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import type { SituacaoPacote } from '@/domain/controle-mofo/controle-mofo-fila';
import type {
  LocalMofo,
  TipoNaoConformidade,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';

export type DiaClima = {
  data: string;
  tempMin: number | null;
  tempMax: number | null;
  chuvaMm: number | null;
  chuvaRotulo: ChuvaRotulo | null;
  calorForte: boolean | null;
};

export type DiaPacote = {
  id: string;
  produtoId: string;
  produtoNome: string;
  situacao: SituacaoPacote;
  tipo: TipoNaoConformidade | null;
  locais: LocalMofo[];
  /** Dias até a não conformidade, ou a idade de quem segue em observação. */
  dias: number | null;
  observacoes: string[];
};

export type DiaObservacaoEmbalagem = { id: string; produtoNome: string; texto: string };

/** O que se sabe sobre um dia de fabricação. */
export type ReclamacaoDia = {
  data: string;
  clima: DiaClima | null;
  contexto: string | null;
  pacotes: DiaPacote[];
  embalagem: DiaObservacaoEmbalagem[];
};

export type ProdutoReclamado = { id: string; nome: string };

export type SituacaoDoMesmoPao = 'nao_acompanhado' | 'mofou' | 'nao_conforme' | 'sem_mofo';

export function pacoteMofou(pacote: DiaPacote): boolean {
  return pacote.situacao === 'mofou' && (pacote.tipo === 'mofo' || pacote.tipo == null);
}

export function resumoDosPacotes(pacotes: DiaPacote[]): string {
  if (pacotes.length === 0) return 'Sem pacote';
  const mofados = pacotes.filter(pacoteMofou).length;
  const singular = mofados === 1 || pacotes.length === 1;
  return `${mofados} de ${pacotes.length} ${singular ? 'mofou' : 'mofaram'}`;
}

export function situacaoDoMesmoPao(
  pacotes: DiaPacote[],
  produtoId: string,
): SituacaoDoMesmoPao {
  const iguais = pacotes.filter((pacote) => pacote.produtoId === produtoId);
  if (iguais.length === 0) return 'nao_acompanhado';
  if (iguais.some(pacoteMofou)) return 'mofou';
  return iguais.some((pacote) => pacote.situacao === 'mofou') ? 'nao_conforme' : 'sem_mofo';
}

export function diaTemObservacao(dia: ReclamacaoDia): boolean {
  return (
    dia.contexto != null ||
    dia.embalagem.length > 0 ||
    dia.pacotes.some((pacote) => pacote.observacoes.length > 0)
  );
}

export function produtosSemPacote(
  pacotes: DiaPacote[],
  reclamados: ProdutoReclamado[],
): ProdutoReclamado[] {
  const acompanhados = new Set(pacotes.map((pacote) => pacote.produtoId));
  return reclamados.filter((produto) => !acompanhados.has(produto.id));
}

/** Primeiro o pão reclamado, depois os que mofaram. */
export function ordenarPacotes(
  pacotes: DiaPacote[],
  reclamados: ProdutoReclamado[],
): DiaPacote[] {
  const ids = new Set(reclamados.map((produto) => produto.id));
  const peso = (pacote: DiaPacote) =>
    (ids.has(pacote.produtoId) ? 0 : 4) +
    (pacoteMofou(pacote) ? 0 : pacote.situacao === 'mofou' ? 1 : 2);
  return [...pacotes].sort(
    (a, b) => peso(a) - peso(b) || a.produtoNome.localeCompare(b.produtoNome, 'pt-BR'),
  );
}
