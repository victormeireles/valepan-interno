import { ControleMofoCalendario } from './controle-mofo-calendario';
import { ControleMofoDurabilidade } from './controle-mofo-durabilidade';
import type { SituacaoPacote } from './controle-mofo-fila';
import type { TipoNaoConformidade } from './controle-mofo-nao-conformidade';

export type ResultadoDurabilidade = 'conforme' | TipoNaoConformidade;

export type PacoteDurabilidadeEntrada = {
  id: string;
  produtoNome: string;
  dataProducao: string;
  criadoEm: string;
  situacao: SituacaoPacote;
  dataMofo: string | null;
  naoConformidadeTipo: TipoNaoConformidade | null;
};

export type BarraDurabilidade = {
  pacoteId: string;
  produtoNome: string;
  dataProducao: string;
  criadoEm: string;
  dias: number;
  resultado: ResultadoDurabilidade;
};

export type ColunaDurabilidade = {
  data: string;
  barras: BarraDurabilidade[];
};

export type SerieDurabilidade = {
  colunas: ColunaDurabilidade[];
  escalaMax: number;
  vazia: boolean;
};

function ordenarBarras(a: BarraDurabilidade, b: BarraDurabilidade): number {
  return a.criadoEm.localeCompare(b.criadoEm) || a.pacoteId.localeCompare(b.pacoteId);
}

export class ControleMofoDurabilidadeSerie {
  constructor(
    private readonly calendario = new ControleMofoCalendario(),
    private readonly durabilidade = new ControleMofoDurabilidade(),
  ) {}

  montar(pacotes: PacoteDurabilidadeEntrada[], hoje: string): SerieDurabilidade {
    const datas = this.janela(hoje);
    const porData = this.agrupar(pacotes, datas, hoje);
    const colunas = datas
      .filter((data) => this.visivel(data, porData))
      .map((data) => ({ data, barras: porData.get(data) ?? [] }));
    const dias = colunas.flatMap((coluna) => coluna.barras.map((barra) => barra.dias));
    return { colunas, escalaMax: Math.max(1, ...dias), vazia: dias.length === 0 };
  }

  private janela(hoje: string): string[] {
    return Array.from({ length: 30 }, (_, indice) => this.calendario.isoDia(hoje, indice - 29));
  }

  private visivel(data: string, porData: Map<string, BarraDurabilidade[]>): boolean {
    const barras = porData.get(data) ?? [];
    return barras.length > 0 || !this.calendario.fimDeSemana(data);
  }

  private agrupar(
    pacotes: PacoteDurabilidadeEntrada[],
    datas: string[],
    hoje: string,
  ): Map<string, BarraDurabilidade[]> {
    const aceitas = new Set(datas);
    const mapa = new Map<string, BarraDurabilidade[]>();
    for (const pacote of pacotes) this.anexar(mapa, aceitas, pacote, hoje);
    for (const lista of mapa.values()) lista.sort(ordenarBarras);
    return mapa;
  }

  private anexar(
    mapa: Map<string, BarraDurabilidade[]>,
    aceitas: Set<string>,
    pacote: PacoteDurabilidadeEntrada,
    hoje: string,
  ): void {
    if (!aceitas.has(pacote.dataProducao)) return;
    const barra = this.barra(pacote, hoje);
    if (!barra) return;
    const lista = mapa.get(pacote.dataProducao) ?? [];
    lista.push(barra);
    mapa.set(pacote.dataProducao, lista);
  }

  private barra(pacote: PacoteDurabilidadeEntrada, hoje: string): BarraDurabilidade | null {
    if (pacote.situacao === 'encerrado') return null;
    if (pacote.situacao === 'em_observacao') {
      return this.montarBarra(pacote, this.durabilidade.idade(pacote.dataProducao, hoje), 'conforme');
    }
    if (!pacote.dataMofo || !pacote.naoConformidadeTipo) return null;
    const dias = this.durabilidade.durabilidade('mofou', pacote.dataProducao, pacote.dataMofo);
    if (dias === null) return null;
    return this.montarBarra(pacote, dias, pacote.naoConformidadeTipo);
  }

  private montarBarra(
    pacote: PacoteDurabilidadeEntrada,
    dias: number,
    resultado: ResultadoDurabilidade,
  ): BarraDurabilidade {
    return {
      pacoteId: pacote.id,
      produtoNome: pacote.produtoNome,
      dataProducao: pacote.dataProducao,
      criadoEm: pacote.criadoEm,
      dias,
      resultado,
    };
  }
}
