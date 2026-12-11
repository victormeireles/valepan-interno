export type UnidadePainel = 'lt' | 'cx' | 'un';

export type MedidasEquivalentes = {
  lt: number;
  cx: number;
  un: number;
};

export type EtapaEvolucao = 'boleado' | 'assado' | 'embalado';

export type DimensoesNativas = {
  latas: number;
  caixas: number;
  pacotes: number;
  unidades: number;
  kg: number;
};

export type FatorOrdem = {
  unidades: number;
  assadeiras: number;
  caixas: number;
  pacotes: number;
};

export type FiltroEvolucao = {
  familiaId: string | null;
  produtoId: string | null;
};

export type RecorteEvolucao = {
  inicio: string;
  fim: string;
  corteMinutos: number | null;
};

export type LancamentoBruto = {
  id: string;
  etapa: EtapaEvolucao;
  produzidoEm: string;
  ordemId: string | null;
  dataOrigem: string | null;
  produtoOrdemId: string | null;
  produtoLancamentoId: string | null;
  familiaOrdemId: string | null;
  familiaLancamentoId: string | null;
  produtoNome: string;
  familiaNome: string;
  ordemRotulo: string;
  latas: number;
  caixas: number;
  pacotes: number;
  unidades: number;
  kg: number;
  fator: FatorOrdem | null;
  mesmoProdutoDaOrdem: boolean;
};

export type LancamentoNormalizado = {
  id: string;
  etapa: EtapaEvolucao;
  dataCivil: string;
  minutos: number;
  ordemId: string | null;
  dataOrigem: string | null;
  produtoOrdemId: string | null;
  produtoLancamentoId: string | null;
  familiaOrdemId: string | null;
  familiaLancamentoId: string | null;
  produtoNome: string;
  familiaNome: string;
  ordemRotulo: string;
  paes: number;
  fora: DimensoesNativas;
  contado: DimensoesNativas;
  medidas: MedidasEquivalentes;
};

export type OrdemContexto = {
  id: string;
  data: string;
  produtoId: string;
  familiaId: string | null;
  produtoNome: string;
  familiaNome: string;
  rotulo: string;
  fator: FatorOrdem;
  fermentacaoFinalizada: boolean;
  fornoFinalizada: boolean;
};

export type PerdaBruta = {
  etapa: 'fermentacao' | 'forno' | 'embalagem';
  data: string;
  produtoId: string | null;
  quantidade: number;
};

export type OpcaoFiltro = { id: string; nome: string; familiaId: string | null };

export type CartaoVolume = {
  etapa: EtapaEvolucao;
  rotulo: string;
  atualPaes: number;
  anteriorPaes: number;
  diferencaPaes: number;
  variacaoPct: number | null;
  semBase: boolean;
  foraAtual: DimensoesNativas;
  detalheAtual: DimensoesNativas;
  detalheAnterior: DimensoesNativas;
  medidasAtual: MedidasEquivalentes;
  medidasAnterior: MedidasEquivalentes;
};

export type ContagemVolume = MedidasEquivalentes;

export type PontoSemana = {
  inicio: string;
  fim: string;
  rotulo: string;
  parcial: boolean;
  boleado: ContagemVolume;
  assado: ContagemVolume;
  embalado: ContagemVolume;
};

export type PontoDia = {
  data: string;
  rotulo: string;
  parcial: boolean;
  futuro: boolean;
  boleado: ContagemVolume;
  assado: ContagemVolume;
  embalado: ContagemVolume;
};

export type FatiaEmbalagem = DimensoesNativas & { paes: number; medidas: MedidasEquivalentes };

export type OrigemEmbalagem = {
  plano: FatiaEmbalagem;
  recuperacao: FatiaEmbalagem;
  semIdentificacao: FatiaEmbalagem;
  posterior: FatiaEmbalagem;
};

export type CartaoRendimento = {
  id: 'boleado-assado' | 'assado-embalado' | 'final';
  rotulo: string;
  numeradorRotulo: string;
  denominadorRotulo: string;
  numerador: number | null;
  denominador: number | null;
  pct: number | null;
  semBase: boolean;
  divergencia: boolean;
  anteriorPct: number | null;
  anteriorSemBase: boolean;
  anteriorDivergencia: boolean;
};

export type LancamentoLinha = {
  etapa: string;
  quando: string;
  detalhe: string;
  medidas: MedidasEquivalentes;
};

export type LinhaRendimento = {
  chave: string;
  ordemId: string | null;
  dataOrigem: string;
  ordemRotulo: string;
  familiaOuSku: string;
  boleado: number | null;
  assado: number | null;
  embalado: number | null;
  aguardandoForno: number;
  aguardandoEmbalagem: number;
  descarte: number;
  semConciliacao: number;
  idadeSaldoDias: number | null;
  divergencia: boolean;
  fora: string | null;
  lancamentos: LancamentoLinha[];
  medidas: {
    boleado: MedidasEquivalentes;
    assado: MedidasEquivalentes;
    embalado: MedidasEquivalentes;
  };
};

export type BlocoRendimento = {
  provisorio: boolean;
  coberturaPct: number | null;
  anteriorCoberturaPct: number | null;
  descartePct: number | null;
  latasDescarteSemOrdem: number;
  kgDescarteSemOrdem: number;
  embaladoSemOrigemPaes: number;
  avisoAcompanhamento: string;
  cartoes: CartaoRendimento[];
  linhas: LinhaRendimento[];
};

export type CoberturaDoPedido = {
  pedido: MedidasEquivalentes;
  boleado: MedidasEquivalentes;
  ordens: number;
  abertas: number;
};

export type VolumeDasOrdens = CoberturaDoPedido & {
  assado: MedidasEquivalentes;
  embalado: MedidasEquivalentes;
};

export type EvolucaoPainel = {
  inicio: string;
  fim: string;
  inicioAnterior: string;
  fimAnterior: string;
  pedido: VolumeDasOrdens;
  pedidoAnterior: VolumeDasOrdens;
  pedidoPorDia: Record<string, CoberturaDoPedido>;
  avisoHorario: string;
  avisoSku: string | null;
  rotuloAtual: string;
  rotuloAnterior: string;
  avisoRecorte: string | null;
  acompanhadaAte: string;
  familias: { id: string; nome: string }[];
  produtos: OpcaoFiltro[];
  volume: {
    cartoes: CartaoVolume[];
    semanas: PontoSemana[];
    dias: Record<string, PontoDia[]>;
    embalagem: OrigemEmbalagem;
    embalagemPorDia: Record<string, OrigemEmbalagem>;
  };
  rendimento: BlocoRendimento | null;
};

export const DIMENSOES_ZERADAS: DimensoesNativas = {
  latas: 0,
  caixas: 0,
  pacotes: 0,
  unidades: 0,
  kg: 0,
};
