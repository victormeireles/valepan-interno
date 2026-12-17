export type AssadeiraEtapaParada = 'forno' | 'embalagem';

export type AssadeiraTipo = {
  id: string;
  nome: string;
  corHex: string | null;
  /** Quantidade em estoque informada no cadastro. */
  quantidade: number;
  ativo: boolean;
};

export type AssadeiraLote = {
  produzidoEm: string;
  assadeiras: number;
};

export type AssadeiraOp = {
  id: string;
  assadeiraId: string;
  produtoNome: string;
  observacao: string;
  dataProducao: string;
  fornoFinalizada: boolean;
  embalagemFinalizada: boolean;
  /** Falso em categorias que não lançam embalagem no app (ex.: pão francês). */
  lancaEmbalagem: boolean;
  fermentacao: AssadeiraLote[];
  forno: AssadeiraLote[];
  /** Total embalado, já convertido para assadeiras. */
  embaladas: number;
};

export type AssadeiraLocalizacaoPrazos = {
  /** Depois disso, o que fermentou e não assou é lançamento esquecido. */
  fornoHoras: number;
  /** Depois disso, o que assou e não embalou é lançamento esquecido. */
  embalagemHoras: number;
  /** Depois disso, o pão fermentado está pronto para assar. */
  fermentacaoMin: number;
  /**
   * Depois disso, o pão assado está pronto para embalar. Sem lançamento de
   * embalagem, é também o tempo até desocupar a assadeira.
   */
  resfriamentoMin: number;
};

export type AssadeiraEspera = {
  aguardandoForno: number;
  /** Parte de `aguardandoForno` que já cumpriu a fermentação. */
  prontasParaAssar: number;
  aguardandoEmbalagem: number;
  /** Parte de `aguardandoEmbalagem` que já cumpriu o resfriamento. */
  prontasParaEmbalar: number;
};

export type AssadeiraOpSaldo = AssadeiraEspera & {
  fornoSemBaixa: number;
  embalagemSemBaixa: number;
};

export type AssadeiraOpOcupacao = AssadeiraEspera & {
  ordemId: string;
  produtoNome: string;
  observacao: string;
  dataProducao: string;
};

export type AssadeiraLocalizacaoLinha = AssadeiraEspera & {
  id: string;
  nome: string;
  corHex: string | null;
  total: number;
  livres: number;
  /** Quanto o uso passa da quantidade cadastrada. */
  excedente: number;
  ops: AssadeiraOpOcupacao[];
};

export type AssadeiraSemBaixa = {
  ordemId: string;
  assadeiraNome: string;
  produtoNome: string;
  dataProducao: string;
  etapa: AssadeiraEtapaParada;
  quantidade: number;
};

export type AssadeirasLocalizacao = {
  linhas: AssadeiraLocalizacaoLinha[];
  semBaixa: AssadeiraSemBaixa[];
};

export type AssadeirasLocalizacaoCarregada = AssadeirasLocalizacao & {
  prazos: AssadeiraLocalizacaoPrazos;
};
