import { ControleMofoCalendario } from '@/domain/controle-mofo/controle-mofo-calendario';
import { ControleMofoFila, type FilaClassificada } from '@/domain/controle-mofo/controle-mofo-fila';
import {
  controleMofoRepository,
  type ControleMofoRepository,
} from '@/data/controle-mofo/ControleMofoRepository';
import type {
  ClimaDiaLeitura,
  OlhadaMofoLeitura,
  PacoteMofoLeitura,
  UsuarioNomeLeitura,
} from '@/data/controle-mofo/controle-mofo-consulta';
import type { ClimaDiaTela, ControleMofoTelaDados, OlhadaTela, PacoteTela } from './controle-mofo-tipos';
import { ControleMofoFotoStorage } from '@/lib/services/controle-mofo-foto-storage';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';

type PermissaoTela = { podeEditar: boolean; podeAdministrar: boolean };

const LOTE_FOTO = 50;

export class ControleMofoTelaLoader {
  constructor(
    private readonly repositorio: ControleMofoRepository = controleMofoRepository,
    private readonly calendario = new ControleMofoCalendario(),
    private readonly fila = new ControleMofoFila(),
    private readonly produtos = new SupabaseProductService(),
    private readonly fotos = new ControleMofoFotoStorage(),
  ) {}

  async carregar(permissao: PermissaoTela): Promise<ControleMofoTelaDados> {
    const agora = new Date();
    const hoje = this.calendario.dia(agora);
    const base = await this.lerBase(hoje);
    const pacotes = this.juntar(base.pacotes, base.olhadas, base.nomes);
    return {
      hoje,
      ...permissao,
      pacotes,
      fila: this.classificar(pacotes, agora),
      janela: this.calendario.janelaEncerrada(hoje),
      climaPorData: this.mapaClima(base.clima),
      ultimaBuscaEm: base.ultimaBuscaEm,
      cortes: base.cortes,
      produtos: base.produtos,
      fotos: await this.assinar(pacotes),
    };
  }

  private async lerBase(hoje: string) {
    const janela = this.calendario.janelaEncerrada(hoje);
    const [pacotes, cortes, ultimaBuscaEm, catalogo] = await Promise.all([
      this.repositorio.listarPacotesLeitura(),
      this.repositorio.lerCortes(),
      this.repositorio.lerUltimaBuscaEm(),
      this.produtos.listProducts(),
    ]);
    const datas = [...janela, ...pacotes.map((pacote) => pacote.dataProducao)];
    const [olhadas, clima] = await Promise.all([
      this.repositorio.listarOlhadasLeitura(pacotes.map((pacote) => pacote.id)),
      this.repositorio.listarClimaPorDatas(datas),
    ]);
    const nomes = await this.repositorio.listarNomesUsuarios(olhadas.map((olhada) => olhada.usuarioId));
    return {
      pacotes,
      cortes,
      ultimaBuscaEm,
      olhadas,
      clima,
      nomes,
      produtos: catalogo.map((produto) => ({ id: produto.id, nome: produto.nome })),
    };
  }

  private juntar(
    pacotes: PacoteMofoLeitura[],
    olhadas: OlhadaMofoLeitura[],
    nomes: UsuarioNomeLeitura[],
  ): PacoteTela[] {
    const nomePorId = new Map(nomes.map((nome) => [nome.id, nome.nome]));
    const porPacote = this.olhadasPorPacote(olhadas, nomePorId);
    return pacotes.map((pacote) => ({ ...pacote, olhadas: porPacote.get(pacote.id) ?? [] }));
  }

  private olhadasPorPacote(
    olhadas: OlhadaMofoLeitura[],
    nomePorId: Map<string, string>,
  ): Map<string, OlhadaTela[]> {
    const porPacote = new Map<string, OlhadaTela[]>();
    for (const olhada of olhadas) this.anexarOlhada(porPacote, olhada, nomePorId);
    for (const lista of porPacote.values()) {
      lista.sort((a, b) => a.olhadoEm.localeCompare(b.olhadoEm));
    }
    return porPacote;
  }

  private anexarOlhada(
    porPacote: Map<string, OlhadaTela[]>,
    olhada: OlhadaMofoLeitura,
    nomePorId: Map<string, string>,
  ): void {
    const lista = porPacote.get(olhada.pacoteId) ?? [];
    lista.push({
      id: olhada.id,
      olhadoEm: olhada.olhadoEm,
      tipo: olhada.tipo,
      usuarioNome: nomePorId.get(olhada.usuarioId) ?? 'Sem nome',
    });
    porPacote.set(olhada.pacoteId, lista);
  }

  private classificar(pacotes: PacoteTela[], agora: Date): FilaClassificada {
    const entradas = pacotes
      .filter((pacote) => pacote.situacao === 'em_observacao')
      .sort((a, b) => a.dataProducao.localeCompare(b.dataProducao) || a.criadoEm.localeCompare(b.criadoEm))
      .map((pacote) => ({
        id: pacote.id,
        situacao: pacote.situacao,
        criadoEm: pacote.criadoEm,
        olhadas: pacote.olhadas.map((olhada) => ({ olhadoEm: olhada.olhadoEm, tipo: olhada.tipo })),
      }));
    return this.fila.classificar(entradas, agora);
  }

  private mapaClima(dias: ClimaDiaLeitura[]): Record<string, ClimaDiaTela> {
    return Object.fromEntries(dias.map((dia) => [dia.data, dia]));
  }

  private async assinar(pacotes: PacoteTela[]): Promise<Record<string, string>> {
    const paths = this.caminhos(pacotes);
    const fotos: Record<string, string> = {};
    for (let i = 0; i < paths.length; i += LOTE_FOTO) {
      const mapa = await this.fotos.signedUrls(paths.slice(i, i + LOTE_FOTO));
      for (const [path, url] of mapa) fotos[path] = url;
    }
    return fotos;
  }

  private caminhos(pacotes: PacoteTela[]): string[] {
    const paths = pacotes.flatMap((pacote) => [pacote.fotoLancamentoPath, pacote.fotoMofoPath]);
    return [...new Set(paths.filter((path): path is string => Boolean(path)))];
  }
}
