import type { ControleMofoRepositorio } from './controle-mofo-registro';

export class ControleMofoRegistroMemoria implements ControleMofoRepositorio {
  pacotes: Array<Record<string, unknown>> = [];
  olhadas: Array<Record<string, unknown>> = [];
  clima: Array<Record<string, unknown>> = [];
  dias: Array<{ data: string; contexto: string; usuarioId: string }> = [];

  async inserirPacote(entrada: {
    produtoId: string;
    dataProducao: string;
    horaEmbalagem: string | null;
    observacao: string | null;
    fotoPath: string | null;
    criadoPor: string;
  }) {
    const id = `p${this.pacotes.length + 1}`;
    this.pacotes.push({
      id,
      ...entrada,
      situacao: 'em_observacao',
      dataMofo: null,
      fotoLancamentoPath: entrada.fotoPath,
      fotoMofoPath: null,
    });
    return { id };
  }

  async inserirOlhada(entrada: { pacoteId: string; usuarioId: string; olhadoEm: string; tipo: string }) {
    this.olhadas.push(entrada);
  }

  async lerPacote(id: string) {
    const pacote = this.pacotes.find((item) => item.id === id);
    if (!pacote) return null;
    return {
      id,
      situacao: pacote.situacao as 'em_observacao' | 'mofou' | 'encerrado',
      dataProducao: String(pacote.dataProducao),
      dataMofo: (pacote.dataMofo as string | null) ?? null,
      fotoLancamentoPath: (pacote.fotoLancamentoPath as string | null) ?? null,
      fotoMofoPath: (pacote.fotoMofoPath as string | null) ?? null,
    };
  }

  async atualizarLancamento(entrada: {
    id: string;
    produtoId: string;
    dataProducao: string;
    horaEmbalagem: string | null;
    observacao: string | null;
    fotoPath: string | null;
  }) {
    const pacote = this.pacotes.find((item) => item.id === entrada.id);
    if (!pacote) return;
    Object.assign(pacote, {
      produtoId: entrada.produtoId,
      dataProducao: entrada.dataProducao,
      horaEmbalagem: entrada.horaEmbalagem,
      observacao: entrada.observacao,
      ...(entrada.fotoPath ? { fotoLancamentoPath: entrada.fotoPath, fotoPath: entrada.fotoPath } : {}),
    });
  }

  async excluirPacote(id: string) {
    this.pacotes = this.pacotes.filter((item) => item.id !== id);
    this.olhadas = this.olhadas.filter((item) => item.pacoteId !== id);
  }

  async marcarMofo(entrada: {
    id: string;
    dataMofo: string;
    observacao: string | null;
    fotoPath: string | null;
    tipo: 'mofo' | 'aspecto_visual' | 'outro';
    locais: Array<'em_cima' | 'lateral' | 'embaixo' | 'dentro'> | null;
  }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, {
      ...entrada,
      situacao: 'mofou',
      fotoMofoPath: entrada.fotoPath,
    });
  }

  async marcarEncerrado(entrada: { id: string; motivo: string; observacao: string | null }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, {
      ...entrada,
      situacao: 'encerrado',
      dataMofo: null,
    });
  }

  async atualizarNaoConformidade(entrada: {
    id: string;
    dataMofo: string;
    observacao: string | null;
    fotoPath: string | null;
    tipo: string;
    locais: Array<'em_cima' | 'lateral' | 'embaixo' | 'dentro'> | null;
  }) {
    const pacote = this.pacotes.find((item) => item.id === entrada.id)!;
    Object.assign(pacote, {
      dataMofo: entrada.dataMofo,
      observacao: entrada.observacao,
      tipo: entrada.tipo,
      locais: entrada.locais,
      ...(entrada.fotoPath ? { fotoMofoPath: entrada.fotoPath } : {}),
    });
  }

  async reabrirPacote(id: string) {
    Object.assign(this.pacotes.find((item) => item.id === id)!, {
      situacao: 'em_observacao',
      motivo: null,
    });
  }

  async desfazerNaoConformidade(id: string) {
    Object.assign(this.pacotes.find((item) => item.id === id)!, {
      situacao: 'em_observacao',
      dataMofo: null,
      tipo: null,
      locais: null,
      fotoMofoPath: null,
    });
  }

  async salvarContextoDia(entrada: { data: string; contexto: string | null; usuarioId: string }) {
    this.dias = this.dias.filter((dia) => dia.data !== entrada.data);
    const contexto = entrada.contexto?.trim() ?? '';
    if (contexto) this.dias.push({ data: entrada.data, contexto, usuarioId: entrada.usuarioId });
  }

  async salvarClima(entrada: Record<string, unknown>) {
    this.clima.push(entrada);
  }

  async limparClima() {
    this.clima.push({ limpo: true });
  }

  async lerCortes() {
    return { moderadaMm: 5, forteMm: 25, calorC: 33 };
  }

  async salvarCortes() {}

  async listarClimaPreenchido() {
    return this.clima
      .filter((linha) =>
        typeof linha.data === 'string'
        && typeof linha.tempMin === 'number'
        && typeof linha.tempMax === 'number'
        && typeof linha.chuvaMm === 'number')
      .map((linha) => ({
        data: linha.data as string,
        tempMin: linha.tempMin as number,
        tempMax: linha.tempMax as number,
        chuvaMm: linha.chuvaMm as number,
      }));
  }
}
