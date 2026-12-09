import type { FilaClassificada, SituacaoPacote, TipoOlhada } from '@/domain/controle-mofo/controle-mofo-fila';
import type { LocalMofo, TipoNaoConformidade } from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import type { ChuvaRotulo, CortesClima } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';

export type OlhadaTela = {
  id: string;
  olhadoEm: string;
  tipo: TipoOlhada;
  usuarioNome: string;
};

export type MotivoEncerramentoTela = 'nao_localizado' | 'parou_de_acompanhar';

export type PacoteTela = {
  id: string;
  produtoId: string;
  produtoNome: string;
  dataProducao: string;
  situacao: SituacaoPacote;
  criadoEm: string;
  fotoLancamentoPath: string | null;
  fotoMofoPath: string | null;
  observacaoLancamento: string | null;
  observacaoMofo: string | null;
  observacaoEncerramento: string | null;
  dataMofo: string | null;
  naoConformidadeTipo: TipoNaoConformidade | null;
  mofoLocal: LocalMofo | null;
  encerramentoMotivo: MotivoEncerramentoTela | null;
  olhadas: OlhadaTela[];
};

export type ClimaDiaTela = {
  data: string;
  tempMin: number | null;
  tempMax: number | null;
  chuvaMm: number | null;
  chuvaRotulo: ChuvaRotulo | null;
  calorForte: boolean | null;
};

export type ProdutoMofoOpcao = { id: string; nome: string };

export type SituacaoHistoricoMofo = '' | 'fechados' | SituacaoPacote;

export type FiltroTipoNaoConformidade = '' | TipoNaoConformidade;

export type FiltroHistoricoMofo = {
  situacao: SituacaoHistoricoMofo;
  tipo: FiltroTipoNaoConformidade;
  produtoId: string;
  de: string;
  ate: string;
};

export const FILTRO_HISTORICO_VAZIO: FiltroHistoricoMofo = {
  situacao: 'fechados',
  tipo: '',
  produtoId: '',
  de: '',
  ate: '',
};

export type ControleMofoTelaDados = {
  hoje: string;
  podeEditar: boolean;
  pacotes: PacoteTela[];
  fila: FilaClassificada;
  climaPorData: Record<string, ClimaDiaTela>;
  produtos: ProdutoMofoOpcao[];
  fotos: Record<string, string>;
};

export type ControleMofoClimaPainel = {
  janela: string[];
  climaPorData: Record<string, ClimaDiaTela>;
  ultimaBuscaEm: string | null;
  cortes: CortesClima;
};

export type AvisoMofo = (tom: 'success' | 'error', texto: string) => void;

export type PacoteMofoAcoes = {
  onEditar: (pacote: PacoteTela) => void;
  onExcluir: (pacote: PacoteTela) => void;
};
