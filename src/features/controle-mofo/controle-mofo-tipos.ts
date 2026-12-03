import type { FilaClassificada, SituacaoPacote, TipoOlhada } from '@/domain/controle-mofo/controle-mofo-fila';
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

export type FiltroHistoricoMofo = {
  situacao: '' | SituacaoPacote;
  produtoId: string;
  de: string;
  ate: string;
};

export const FILTRO_HISTORICO_VAZIO: FiltroHistoricoMofo = {
  situacao: '',
  produtoId: '',
  de: '',
  ate: '',
};

export type ControleMofoTelaDados = {
  hoje: string;
  podeEditar: boolean;
  podeAdministrar: boolean;
  pacotes: PacoteTela[];
  fila: FilaClassificada;
  janela: string[];
  climaPorData: Record<string, ClimaDiaTela>;
  ultimaBuscaEm: string | null;
  cortes: CortesClima;
  produtos: ProdutoMofoOpcao[];
  fotos: Record<string, string>;
};

export type AvisoMofo = (tom: 'success' | 'error', texto: string) => void;
