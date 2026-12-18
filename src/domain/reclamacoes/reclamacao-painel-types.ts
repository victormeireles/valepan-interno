export type ReclamacaoBaseData = 'fabricacao' | 'problema';

/** Datas ISO, com início e fim incluídos. */
export type ReclamacaoPeriodo = { inicio: string; fim: string };

export type CaixasEmbaladasSemana = { semana: string; caixas: number };

export type PainelCategoria = { nome: string; caixas: number; reclamacoes: number };

export type PainelSemana = ReclamacaoPeriodo & {
  caixas: number;
  caixasPrincipal: number;
  reclamacoes: number;
  categorias: PainelCategoria[];
  porMil: number | null;
  aberta: boolean;
};

export type PainelDia = {
  data: string;
  caixas: number;
  reclamacoes: number;
  clientes: number;
};

export type ReclamacaoPainel = {
  periodo: ReclamacaoPeriodo;
  caixas: number;
  reclamacoes: number;
  semQuantidade: number;
  principal: PainelCategoria | null;
  semanas: PainelSemana[];
  piorSemana: PainelSemana | null;
  pioresDias: PainelDia[];
  categoriasUsadas: { categoriaId: string; categoriaNome: string }[];
};
