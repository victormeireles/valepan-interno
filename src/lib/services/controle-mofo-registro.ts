import { ControleMofoCalendario } from '../../domain/controle-mofo/controle-mofo-calendario';
import {
  CORTES_INICIAIS,
  ControleMofoClimaRotulo,
  type CortesClima,
} from '../../domain/controle-mofo/controle-mofo-clima-rotulo';
import { ControleMofoDurabilidade } from '../../domain/controle-mofo/controle-mofo-durabilidade';
import { ControleMofoHoraEmbalagem } from '../../domain/controle-mofo/controle-mofo-hora';
import {
  ControleMofoNaoConformidade,
  type LocalMofo,
  type TipoNaoConformidade,
} from '../../domain/controle-mofo/controle-mofo-nao-conformidade';

type TipoOlhada = 'lancamento' | 'conforme' | 'mofo' | 'encerramento';
type SituacaoPacote = 'em_observacao' | 'mofou' | 'encerrado';
type MotivoEncerramento = 'nao_localizado' | 'parou_de_acompanhar';

export interface NovoPacote {
  produtoId: string;
  dataProducao: string;
  horaEmbalagem: string | null;
  observacao: string | null;
  foto: Uint8Array | null;
  usuarioId: string;
  agora: Date;
}

export interface EditarPacote {
  pacoteId: string;
  produtoId: string;
  dataProducao: string;
  horaEmbalagem: string | null;
  observacao: string | null;
  foto: Uint8Array | null;
  agora: Date;
}

export interface ControleMofoRepositorio {
  inserirPacote(entrada: {
    produtoId: string;
    dataProducao: string;
    horaEmbalagem: string | null;
    observacao: string | null;
    fotoPath: string | null;
    criadoPor: string;
  }): Promise<{ id: string }>;
  inserirOlhada(entrada: {
    pacoteId: string;
    usuarioId: string;
    olhadoEm: string;
    tipo: TipoOlhada;
  }): Promise<void>;
  lerPacote(id: string): Promise<{
    id: string;
    situacao: SituacaoPacote;
    dataProducao: string;
    dataMofo: string | null;
    fotoLancamentoPath: string | null;
    fotoMofoPath: string | null;
  } | null>;
  atualizarLancamento(entrada: {
    id: string;
    produtoId: string;
    dataProducao: string;
    horaEmbalagem: string | null;
    observacao: string | null;
    fotoPath: string | null;
  }): Promise<void>;
  excluirPacote(id: string): Promise<void>;
  marcarMofo(entrada: {
    id: string;
    dataMofo: string;
    observacao: string | null;
    fotoPath: string | null;
    tipo: TipoNaoConformidade;
    locais: LocalMofo[] | null;
  }): Promise<void>;
  marcarEncerrado(entrada: {
    id: string;
    motivo: MotivoEncerramento;
    observacao: string | null;
  }): Promise<void>;
  atualizarNaoConformidade(entrada: {
    id: string;
    dataMofo: string;
    observacao: string | null;
    fotoPath: string | null;
    tipo: TipoNaoConformidade;
    locais: LocalMofo[] | null;
  }): Promise<void>;
  salvarContextoDia(entrada: { data: string; contexto: string | null; usuarioId: string }): Promise<void>;
  reabrirPacote(id: string): Promise<void>;
  desfazerNaoConformidade(id: string): Promise<void>;
  salvarClima(entrada: {
    data: string;
    tempMin: number;
    tempMax: number;
    chuvaMm: number;
    chuvaRotulo: 'sem_chuva' | 'moderada' | 'forte';
    calorForte: boolean;
    usuarioId: string;
  }): Promise<void>;
  limparClima(data: string): Promise<void>;
  lerCortes(): Promise<CortesClima>;
  salvarCortes(cortes: CortesClima): Promise<void>;
  listarClimaPreenchido(): Promise<
    Array<{ data: string; tempMin: number; tempMax: number; chuvaMm: number }>
  >;
}

export interface ControleMofoFotoStorage {
  upload(foto: Uint8Array): Promise<string>;
}

interface OlhadaEntrada {
  pacoteId: string;
  usuarioId: string;
  agora: Date;
}

interface MofoEntrada extends OlhadaEntrada {
  dataMofo: string;
  observacao: string | null;
  foto: Uint8Array | null;
  tipo: string;
  locais: readonly string[];
  contextoDia: string | null;
}

interface EncerramentoEntrada extends OlhadaEntrada {
  motivo: MotivoEncerramento;
  observacao: string | null;
}

interface ClimaEntrada {
  data: string;
  tempMin: number;
  tempMax: number;
  chuvaMm: number;
  usuarioId: string;
}

export class ControleMofoRegistro {
  private readonly durabilidade = new ControleMofoDurabilidade();
  private readonly horaEmbalagem = new ControleMofoHoraEmbalagem();
  private readonly naoConformidade = new ControleMofoNaoConformidade();
  private readonly calendario = new ControleMofoCalendario();
  private readonly climaRotulo = new ControleMofoClimaRotulo();

  constructor(
    private readonly repositorio: ControleMofoRepositorio,
    private readonly fotoStorage: ControleMofoFotoStorage,
  ) {}

  async lancar(entrada: NovoPacote): Promise<string> {
    this.validarProducao(entrada.dataProducao, entrada.agora);
    const horaEmbalagem = this.horaDe(entrada.horaEmbalagem, true);
    const fotoPath = await this.enviarFoto(entrada.foto);
    const pacote = await this.repositorio.inserirPacote({
      produtoId: entrada.produtoId,
      dataProducao: entrada.dataProducao,
      horaEmbalagem,
      observacao: entrada.observacao,
      fotoPath,
      criadoPor: entrada.usuarioId,
    });
    await this.registrarOlhada(pacote.id, entrada.usuarioId, entrada.agora, 'lancamento');
    return pacote.id;
  }

  async conforme(entrada: OlhadaEntrada): Promise<void> {
    await this.exigirEmObservacao(entrada.pacoteId);
    await this.registrarOlhada(
      entrada.pacoteId,
      entrada.usuarioId,
      entrada.agora,
      'conforme',
    );
  }

  async mofar(entrada: MofoEntrada): Promise<void> {
    const pacote = await this.exigirEmObservacao(entrada.pacoteId);
    const classificacao = this.classificar(entrada);
    this.validarMofo(entrada.dataMofo, pacote.dataProducao, entrada.agora);
    const fotoPath = await this.enviarFoto(entrada.foto);
    await this.repositorio.marcarMofo({
      id: entrada.pacoteId,
      dataMofo: entrada.dataMofo,
      observacao: entrada.observacao,
      fotoPath,
      tipo: classificacao.tipo,
      locais: this.locaisDe(classificacao),
    });
    await this.salvarDia(pacote.dataProducao, entrada);
    await this.registrarOlhada(entrada.pacoteId, entrada.usuarioId, entrada.agora, 'mofo');
  }

  async encerrar(entrada: EncerramentoEntrada): Promise<void> {
    await this.exigirEmObservacao(entrada.pacoteId);
    await this.repositorio.marcarEncerrado({
      id: entrada.pacoteId,
      motivo: entrada.motivo,
      observacao: entrada.observacao,
    });
    await this.registrarOlhada(
      entrada.pacoteId,
      entrada.usuarioId,
      entrada.agora,
      'encerramento',
    );
  }

  async editarNaoConformidade(entrada: MofoEntrada): Promise<{ fotoAntiga: string | null }> {
    const pacote = await this.exigirMofou(entrada.pacoteId);
    const classificacao = this.classificar(entrada);
    this.validarMofo(entrada.dataMofo, pacote.dataProducao, entrada.agora);
    const fotoPath = await this.enviarFoto(entrada.foto);
    await this.repositorio.atualizarNaoConformidade({
      id: entrada.pacoteId,
      dataMofo: entrada.dataMofo,
      observacao: entrada.observacao,
      fotoPath,
      tipo: classificacao.tipo,
      locais: this.locaisDe(classificacao),
    });
    await this.salvarDia(pacote.dataProducao, entrada);
    return { fotoAntiga: fotoPath ? pacote.fotoMofoPath : null };
  }

  async reabrir(pacoteId: string): Promise<void> {
    const pacote = await this.exigirPacote(pacoteId);
    if (pacote.situacao !== 'encerrado') throw new Error('Este pacote não está encerrado.');
    await this.repositorio.reabrirPacote(pacoteId);
  }

  async desfazerNaoConformidade(pacoteId: string): Promise<{ fotos: string[] }> {
    const pacote = await this.exigirMofou(pacoteId);
    await this.repositorio.desfazerNaoConformidade(pacoteId);
    return { fotos: pacote.fotoMofoPath ? [pacote.fotoMofoPath] : [] };
  }

  async editar(entrada: EditarPacote): Promise<{ fotoAntiga: string | null }> {
    const pacote = await this.exigirPacote(entrada.pacoteId);
    this.validarProducao(entrada.dataProducao, entrada.agora);
    this.validarDataComMofo(entrada.dataProducao, pacote.dataMofo, entrada.agora);
    const horaEmbalagem = this.horaDe(entrada.horaEmbalagem, false);
    const fotoPath = await this.enviarFoto(entrada.foto);
    await this.repositorio.atualizarLancamento({
      id: entrada.pacoteId,
      produtoId: entrada.produtoId,
      dataProducao: entrada.dataProducao,
      horaEmbalagem,
      observacao: entrada.observacao,
      fotoPath,
    });
    return { fotoAntiga: fotoPath ? pacote.fotoLancamentoPath : null };
  }

  async excluir(pacoteId: string): Promise<{ fotos: string[] }> {
    const pacote = await this.exigirPacote(pacoteId);
    await this.repositorio.excluirPacote(pacoteId);
    return { fotos: this.fotosDo(pacote) };
  }

  async corrigirClima(entrada: ClimaEntrada): Promise<void> {
    const cortes = (await this.repositorio.lerCortes()) ?? CORTES_INICIAIS;
    await this.salvarClima(entrada, cortes);
  }

  async limparClima(data: string): Promise<void> {
    await this.repositorio.limparClima(data);
  }

  async alterarCortes(cortes: CortesClima, usuarioId: string): Promise<void> {
    await this.repositorio.salvarCortes(cortes);
    const linhas = await this.repositorio.listarClimaPreenchido();
    await Promise.all(
      linhas.map((linha) =>
        this.salvarClima({ ...linha, usuarioId }, cortes),
      ),
    );
  }

  private async salvarClima(entrada: ClimaEntrada, cortes: CortesClima): Promise<void> {
    const rotulo = this.climaRotulo.aplicar(entrada.tempMax, entrada.chuvaMm, cortes);
    await this.repositorio.salvarClima({ ...entrada, ...rotulo });
  }

  private horaDe(valor: string | null, obrigatoria: boolean): string | null {
    this.exigirValido(this.horaEmbalagem.validar(valor, obrigatoria));
    return this.horaEmbalagem.canonico(valor);
  }

  private validarProducao(dataProducao: string, agora: Date): void {
    const hoje = this.calendario.dia(agora);
    this.exigirValido(this.durabilidade.validarProducao(dataProducao, hoje));
  }

  private async enviarFoto(foto: Uint8Array | null): Promise<string | null> {
    if (!foto) return null;
    this.exigirValido(this.durabilidade.validarFoto(foto.byteLength));
    return this.fotoStorage.upload(foto);
  }

  private classificar(entrada: MofoEntrada) {
    return this.naoConformidade.interpretar(entrada.tipo, entrada.locais);
  }

  private locaisDe(classificacao: { tipo: TipoNaoConformidade; locais: LocalMofo[] }): LocalMofo[] | null {
    return classificacao.tipo === 'mofo' ? classificacao.locais : null;
  }

  private async salvarDia(data: string, entrada: MofoEntrada): Promise<void> {
    await this.repositorio.salvarContextoDia({
      data,
      contexto: entrada.contextoDia,
      usuarioId: entrada.usuarioId,
    });
  }

  private validarMofo(dataMofo: string, dataProducao: string, agora: Date): void {
    this.exigirValido(
      this.durabilidade.validarMofo(dataMofo, dataProducao, this.calendario.dia(agora)),
    );
  }

  private async exigirEmObservacao(pacoteId: string) {
    const pacote = await this.repositorio.lerPacote(pacoteId);
    if (!pacote || pacote.situacao !== 'em_observacao') {
      throw new Error('Pacote não está em observação.');
    }
    return pacote;
  }

  private async exigirMofou(pacoteId: string) {
    const pacote = await this.repositorio.lerPacote(pacoteId);
    if (!pacote || pacote.situacao !== 'mofou') {
      throw new Error('Este pacote não está como não conforme.');
    }
    return pacote;
  }

  private async exigirPacote(pacoteId: string) {
    const pacote = await this.repositorio.lerPacote(pacoteId);
    if (!pacote) throw new Error('Pacote não encontrado.');
    return pacote;
  }

  private validarDataComMofo(dataProducao: string, dataMofo: string | null, agora: Date): void {
    if (!dataMofo) return;
    this.exigirValido(
      this.durabilidade.validarMofo(dataMofo, dataProducao, this.calendario.dia(agora)),
    );
  }

  private fotosDo(pacote: { fotoLancamentoPath: string | null; fotoMofoPath: string | null }): string[] {
    return [pacote.fotoLancamentoPath, pacote.fotoMofoPath].filter(
      (path): path is string => Boolean(path),
    );
  }

  private async registrarOlhada(
    pacoteId: string,
    usuarioId: string,
    agora: Date,
    tipo: TipoOlhada,
  ): Promise<void> {
    await this.repositorio.inserirOlhada({
      pacoteId,
      usuarioId,
      olhadoEm: agora.toISOString(),
      tipo,
    });
  }

  private exigirValido(erro: string | null): void {
    if (erro) throw new Error(erro);
  }
}
