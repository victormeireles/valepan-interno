import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import type { SituacaoPacote, TipoOlhada } from '@/domain/controle-mofo/controle-mofo-fila';
import type { ChuvaRotulo } from '@/domain/controle-mofo/controle-mofo-clima-rotulo';
import {
  ROTULO_TIPO_NAO_CONFORMIDADE,
  type LocalMofo,
  type TipoNaoConformidade,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import type { ClimaDiaTela, FiltroHistoricoMofo, OlhadaTela } from './controle-mofo-tipos';
import { controleMofoNumero } from './controle-mofo-numero';

const ROTULO_CHUVA: Record<ChuvaRotulo, string> = {
  sem_chuva: 'Sem chuva',
  moderada: 'Chuva moderada',
  forte: 'Chuva forte',
};

export type IconeClima = 'vazio' | 'sol' | 'moderada' | 'forte';

export type MarcadorClima = {
  icone: IconeClima;
  calor: boolean;
  rotulo: string;
  minima: string | null;
  maxima: string | null;
  milimetros: string | null;
};

const MARCADOR_SEM_CLIMA: MarcadorClima = {
  icone: 'vazio',
  calor: false,
  rotulo: 'Sem clima',
  minima: null,
  maxima: null,
  milimetros: null,
};

export const ROTULO_SITUACAO: Record<SituacaoPacote, string> = {
  em_observacao: 'Em observação',
  mofou: 'Não conforme',
  encerrado: 'Encerrado',
};

export const ROTULO_TIPO_OLHADA: Record<TipoOlhada, string> = {
  lancamento: 'Lançamento',
  conforme: 'Conforme',
  mofo: 'Não conforme',
  encerramento: 'Encerramento',
};

const FRASE_LOCAL_MOFO: Record<LocalMofo, string> = {
  em_cima: 'em cima',
  lateral: 'na lateral',
  embaixo: 'embaixo',
  dentro: 'dentro',
};

export const ROTULO_MOTIVO = {
  nao_localizado: 'Não localizado',
  parou_de_acompanhar: 'Parou de acompanhar',
} as const;

export const ANEL_FOCO =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2';

type PacoteFiltravel = {
  situacao: SituacaoPacote;
  produtoId: string;
  dataProducao: string;
  naoConformidadeTipo: TipoNaoConformidade | null;
};

export class ControleMofoApresentacao {
  constructor(private readonly durabilidade = new ControleMofoDurabilidade()) {}

  idadeTexto(dataProducao: string, hoje: string): string {
    const dias = this.durabilidade.idade(dataProducao, hoje);
    return dias === 1 ? 'há 1 dia' : `há ${dias} dias`;
  }

  diasHistorico(
    situacao: SituacaoPacote,
    dataProducao: string,
    dataMofo: string | null,
    hoje: string,
  ): number | null {
    if (situacao === 'encerrado') return null;
    if (situacao === 'mofou') return this.durabilidade.durabilidade(situacao, dataProducao, dataMofo);
    return this.durabilidade.idade(dataProducao, hoje);
  }

  preenchido(dia: ClimaDiaTela | undefined): dia is ClimaDiaPreenchido {
    return dia != null && dia.tempMin != null && dia.tempMax != null && dia.chuvaMm != null;
  }

  rotuloNaoConformidade(tipo: TipoNaoConformidade | null, locais: readonly LocalMofo[]): string | null {
    if (!tipo) return null;
    if (tipo !== 'mofo' || locais.length === 0) return ROTULO_TIPO_NAO_CONFORMIDADE[tipo];
    return `Mofo ${juntarLocais(locais.map((local) => FRASE_LOCAL_MOFO[local]))}`;
  }

  rotuloClima(dia: ClimaDiaTela | undefined): string {
    if (!dia || !this.preenchido(dia)) return 'sem clima';
    if (!dia.chuvaRotulo) return 'sem rótulo';
    const chuva = ROTULO_CHUVA[dia.chuvaRotulo];
    return dia.calorForte ? `${chuva}, calor forte` : chuva;
  }

  marcadorClima(dia: ClimaDiaTela | undefined): MarcadorClima {
    if (!this.preenchido(dia)) return MARCADOR_SEM_CLIMA;
    return {
      icone: iconeDaChuva(dia.chuvaRotulo),
      calor: dia.calorForte === true,
      rotulo: rotuloVisivel(this.rotuloClima(dia)),
      minima: medidaClima(dia.tempMin, '°C'),
      maxima: medidaClima(dia.tempMax, '°C'),
      milimetros: medidaClima(dia.chuvaMm, 'mm'),
    };
  }

  legendaClima(marcador: MarcadorClima): string {
    const { rotulo, minima, maxima, milimetros } = marcador;
    if (minima == null || maxima == null || milimetros == null) return rotulo;
    return `${rotulo}. Mínima ${minima}, máxima ${maxima}, chuva ${milimetros}.`;
  }

  diasSemClima(janela: readonly string[], climaPorData: Record<string, ClimaDiaTela | undefined>): string[] {
    return janela.filter((data) => !this.preenchido(climaPorData[data]));
  }

  textoBusca(iso: string | null): string {
    if (!iso) return 'Última busca: sem registro';
    return `Última busca ${this.instante(iso)}`;
  }

  textoDiasSemClima(quantidade: number): string {
    return quantidade === 1 ? '1 dia sem clima' : `${quantidade} dias sem clima`;
  }

  textoDia(iso: string): string {
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(new Date(`${iso}T12:00:00Z`));
  }

  resumoFila(atrasados: number, hoje: number, conferidos: number): string {
    return [
      this.contar(atrasados, 'atrasado', 'atrasados'),
      this.contar(hoje, 'para hoje', 'para hoje'),
      this.contar(conferidos, 'conferido', 'conferidos'),
    ].join(' · ');
  }

  private contar(quantidade: number, um: string, varios: string): string {
    return `${quantidade} ${quantidade === 1 ? um : varios}`;
  }

  instante(iso: string): string {
    const data = new Date(iso);
    if (Number.isNaN(data.getTime())) return iso;
    return new Intl.DateTimeFormat('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(data);
  }

  ultimaOlhada(olhadas: OlhadaTela[]): OlhadaTela | null {
    return olhadas.reduce<OlhadaTela | null>((atual, olhada) => {
      if (!atual || olhada.olhadoEm > atual.olhadoEm) return olhada;
      return atual;
    }, null);
  }

  textoUltimaOlhada(olhadas: OlhadaTela[]): string {
    const ultima = this.ultimaOlhada(olhadas);
    if (!ultima) return 'Sem olhada';
    const tipo = ROTULO_TIPO_OLHADA[ultima.tipo];
    return `Última olhada: ${tipo}, ${ultima.usuarioNome}, ${this.instante(ultima.olhadoEm)}`;
  }

  filtrarHistorico<T extends PacoteFiltravel>(
    pacotes: T[],
    situacao: SituacaoPacote,
    filtro: FiltroHistoricoMofo,
  ): T[] {
    return pacotes.filter((pacote) => this.passaFiltro(pacote, situacao, filtro));
  }

  private passaFiltro(
    pacote: PacoteFiltravel,
    situacao: SituacaoPacote,
    filtro: FiltroHistoricoMofo,
  ): boolean {
    if (pacote.situacao !== situacao) return false;
    if (filtro.tipo && pacote.naoConformidadeTipo !== filtro.tipo) return false;
    if (filtro.produtoId && pacote.produtoId !== filtro.produtoId) return false;
    if (filtro.de && pacote.dataProducao < filtro.de) return false;
    if (filtro.ate && pacote.dataProducao > filtro.ate) return false;
    return true;
  }
}

type ClimaDiaPreenchido = ClimaDiaTela & {
  tempMin: number;
  tempMax: number;
  chuvaMm: number;
};

function iconeDaChuva(rotulo: ChuvaRotulo | null): IconeClima {
  if (rotulo === 'forte') return 'forte';
  if (rotulo === 'moderada') return 'moderada';
  if (rotulo === 'sem_chuva') return 'sol';
  return 'vazio';
}

function rotuloVisivel(rotulo: string): string {
  if (rotulo === 'sem clima') return 'Sem clima';
  if (rotulo === 'sem rótulo') return 'Sem rótulo';
  return rotulo;
}

function medidaClima(valor: number | null, unidade: string): string | null {
  if (valor == null) return null;
  return `${controleMofoNumero.exibir(valor)} ${unidade}`;
}

function juntarLocais(frases: string[]): string {
  if (frases.length <= 1) return frases[0] ?? '';
  const ultima = frases[frases.length - 1];
  return `${frases.slice(0, -1).join(', ')} e ${ultima}`;
}

export const controleMofoApresentacao = new ControleMofoApresentacao();
