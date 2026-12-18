import type { ReclamacaoUnidade } from './reclamacao-unidade';
import type { ReclamacaoBaseData } from './reclamacao-painel-types';
import type { OperacaoAutor } from '@/domain/auditoria/operacao-autor';

export type ReclamacaoCategoriaRecord = {
  id: string;
  nome: string;
  ordem: number;
  ativa: boolean;
  exigeObservacao: boolean;
};

export type ReclamacaoOpcao = {
  id: string;
  nome: string;
};

export type ReclamacaoFotoRecord = {
  id: string;
  storagePath: string;
  ordem: number;
  signedUrl: string | null;
};

export type ReclamacaoListFiltro = {
  clienteId: string | null;
  produtoId: string | null;
  categoriaId: string | null;
  /** Data usada no período, na ordem da lista e no painel. */
  base: ReclamacaoBaseData;
  de: string | null;
  ate: string | null;
};

export type ReclamacaoListItem = {
  id: string;
  clienteId: string;
  clienteNome: string;
  produtoId: string;
  produtoNome: string;
  categoriaId: string;
  categoriaNome: string;
  categoriaExigeObservacao: boolean;
  observacao: string | null;
  dataFabricacao: string;
  dataProblema: string;
  quantidade: number | null;
  unidade: ReclamacaoUnidade | null;
  caixas: number | null;
  fotos: ReclamacaoFotoRecord[];
  createdAt: string;
} & OperacaoAutor;

/** Só o que o painel soma, sem fotos nem observação. */
export type ReclamacaoPainelItem = Pick<
  ReclamacaoListItem,
  | 'clienteId'
  | 'categoriaId'
  | 'categoriaNome'
  | 'dataFabricacao'
  | 'dataProblema'
  | 'caixas'
>;
