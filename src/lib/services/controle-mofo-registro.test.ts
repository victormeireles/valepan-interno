import { describe, expect, it } from 'vitest';
import { ControleMofoRegistro, type ControleMofoRepositorio } from './controle-mofo-registro';

class Memoria implements ControleMofoRepositorio {
  pacotes: Array<Record<string, unknown>> = [];
  olhadas: Array<Record<string, unknown>> = [];
  clima: Array<Record<string, unknown>> = [];
  async inserirPacote(entrada: { produtoId: string; dataProducao: string; observacao: string | null; fotoPath: string | null; criadoPor: string }) {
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
    observacao: string | null;
    fotoPath: string | null;
  }) {
    const pacote = this.pacotes.find((item) => item.id === entrada.id);
    if (!pacote) return;
    Object.assign(pacote, {
      produtoId: entrada.produtoId,
      dataProducao: entrada.dataProducao,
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
    local: 'em_cima' | 'lateral' | 'embaixo' | 'dentro' | null;
  }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, {
      ...entrada,
      situacao: 'mofou',
      fotoMofoPath: entrada.fotoPath,
    });
  }
  async marcarEncerrado(entrada: { id: string; motivo: string; observacao: string | null }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, { ...entrada, situacao: 'encerrado', dataMofo: null });
  }
  async atualizarNaoConformidade(entrada: {
    id: string;
    dataMofo: string;
    observacao: string | null;
    fotoPath: string | null;
    tipo: string;
    local: string | null;
  }) {
    const pacote = this.pacotes.find((item) => item.id === entrada.id)!;
    Object.assign(pacote, {
      dataMofo: entrada.dataMofo,
      observacao: entrada.observacao,
      tipo: entrada.tipo,
      local: entrada.local,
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
      local: null,
      fotoMofoPath: null,
    });
  }
  async salvarClima(entrada: Record<string, unknown>) { this.clima.push(entrada); }
  async limparClima() { this.clima.push({ limpo: true }); }
  async lerCortes() { return { moderadaMm: 5, forteMm: 25, calorC: 33 }; }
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

const agora = new Date('2026-12-02T15:00:00Z');

describe('ControleMofoRegistro', () => {
  it('lançar grava o pacote e a olhada de lançamento', async () => {
    const repo = new Memoria();
    const id = await new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' }).lancar({
      produtoId: 'prod', dataProducao: '2026-12-02', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    expect(id).toBe('p1');
    expect(repo.olhadas[0]).toMatchObject({ tipo: 'lancamento' });
  });

  it('produção futura não insere', async () => {
    const repo = new Memoria();
    await expect(new ControleMofoRegistro(repo, { upload: async () => 'x' }).lancar({
      produtoId: 'prod', dataProducao: '2026-12-03', observacao: null, foto: null, usuarioId: 'u', agora,
    })).rejects.toThrow('Data inválida');
    expect(repo.pacotes).toHaveLength(0);
  });

  it('mofo sem foto grava a data e foto grande não muda o pacote', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    const outro = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-30', observacao: null, foto: null, tipo: 'mofo', local: 'em_cima', usuarioId: 'u', agora,
    });
    expect(repo.pacotes[0]).toMatchObject({
      dataMofo: '2026-11-30', situacao: 'mofou', tipo: 'mofo', local: 'em_cima',
    });
    await expect(registro.mofar({
      pacoteId: outro, dataMofo: '2026-11-30', observacao: null, foto: new Uint8Array(4194305), tipo: 'outro', local: null, usuarioId: 'u', agora,
    })).rejects.toThrow('Foto muito grande. Máximo de 4 MB.');
    expect(repo.pacotes[1]).toMatchObject({ situacao: 'em_observacao', dataMofo: null });
  });

  it('encerrar não cria data de mofo', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-02', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.encerrar({ pacoteId: id, motivo: 'nao_localizado', observacao: null, usuarioId: 'u', agora });
    expect(repo.pacotes[0]).toMatchObject({ situacao: 'encerrado', dataMofo: null, motivo: 'nao_localizado' });
  });

  it('correção de 13,8 mm a 28 °C fica moderada e sem calor forte', async () => {
    const repo = new Memoria();
    await new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' }).corrigirClima({
      data: '2026-12-01', tempMin: 21, tempMax: 28, chuvaMm: 13.8, usuarioId: 'u',
    });
    expect(repo.clima[0]).toMatchObject({ chuvaRotulo: 'moderada', calorForte: false });
  });

  it('alterar cortes recalcula o rótulo preservando a temperatura mínima', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    await registro.corrigirClima({
      data: '2026-12-01', tempMin: 21, tempMax: 28, chuvaMm: 13.8, usuarioId: 'u',
    });

    await registro.alterarCortes(
      { moderadaMm: 20, forteMm: 25, calorC: 33 },
      'admin',
    );

    expect(repo.clima[1]).toMatchObject({
      data: '2026-12-01',
      tempMin: 21,
      chuvaRotulo: 'sem_chuva',
      calorForte: false,
    });
  });

  it('editar troca produto e data sem gravar olhada', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'nova.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-01', observacao: 'antes', foto: null, usuarioId: 'u', agora,
    });
    const resultado = await registro.editar({
      pacoteId: id,
      produtoId: 'outro',
      dataProducao: '2026-11-30',
      observacao: 'depois',
      foto: null,
      agora,
    });
    expect(resultado).toEqual({ fotoAntiga: null });
    expect(repo.pacotes[0]).toMatchObject({
      produtoId: 'outro',
      dataProducao: '2026-11-30',
      observacao: 'depois',
    });
    expect(repo.olhadas).toHaveLength(1);
  });

  it('editar com foto nova devolve o caminho antigo', async () => {
    const repo = new Memoria();
    const fotos = ['foto.jpg', 'nova.jpg'];
    const registro = new ControleMofoRegistro(repo, { upload: async () => fotos.shift() ?? 'extra.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod',
      dataProducao: '2026-12-01',
      observacao: null,
      foto: new Uint8Array([1]),
      usuarioId: 'u',
      agora,
    });
    const resultado = await registro.editar({
      pacoteId: id,
      produtoId: 'prod',
      dataProducao: '2026-12-01',
      observacao: null,
      foto: new Uint8Array([2]),
      agora,
    });
    expect(resultado).toEqual({ fotoAntiga: 'foto.jpg' });
    expect(repo.pacotes[0]).toMatchObject({ fotoLancamentoPath: 'nova.jpg' });
  });

  it('editar data depois do mofo não grava', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-20', observacao: null, foto: null, tipo: 'aspecto_visual', local: null, usuarioId: 'u', agora,
    });
    await expect(registro.editar({
      pacoteId: id,
      produtoId: 'prod',
      dataProducao: '2026-11-21',
      observacao: null,
      foto: null,
      agora,
    })).rejects.toThrow('Data inválida');
    expect(repo.pacotes[0]).toMatchObject({ dataProducao: '2026-11-13' });
  });

  it('editar pacote inexistente falha', async () => {
    const repo = new Memoria();
    await expect(new ControleMofoRegistro(repo, { upload: async () => 'x' }).editar({
      pacoteId: 'sumiu',
      produtoId: 'prod',
      dataProducao: '2026-12-01',
      observacao: null,
      foto: null,
      agora,
    })).rejects.toThrow('Pacote não encontrado.');
  });

  it('excluir remove o pacote, as olhadas e devolve as fotos', async () => {
    const repo = new Memoria();
    const fotos = ['lanc.jpg', 'mofo.jpg'];
    const registro = new ControleMofoRegistro(repo, { upload: async () => fotos.shift() ?? 'extra.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod',
      dataProducao: '2026-11-13',
      observacao: null,
      foto: new Uint8Array([1]),
      usuarioId: 'u',
      agora,
    });
    await registro.mofar({
      pacoteId: id,
      dataMofo: '2026-11-30',
      observacao: null,
      foto: new Uint8Array([2]),
      tipo: 'mofo',
      local: 'dentro',
      usuarioId: 'u',
      agora,
    });
    const resultado = await registro.excluir(id);
    expect(resultado).toEqual({ fotos: ['lanc.jpg', 'mofo.jpg'] });
    expect(repo.pacotes).toHaveLength(0);
    expect(repo.olhadas).toHaveLength(0);
  });

  it('editar não conformidade troca o tipo e devolve a foto antiga', async () => {
    const repo = new Memoria();
    const fotos = ['mofo.jpg', 'nova.jpg'];
    const registro = new ControleMofoRegistro(repo, { upload: async () => fotos.shift() ?? 'extra.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-20', observacao: 'seco', foto: new Uint8Array([1]), tipo: 'aspecto_visual', local: null, usuarioId: 'u', agora,
    });
    const resultado = await registro.editarNaoConformidade({
      pacoteId: id, dataMofo: '2026-11-21', observacao: 'mofo em cima', foto: new Uint8Array([2]), tipo: 'mofo', local: 'em_cima', usuarioId: 'u', agora,
    });
    expect(resultado).toEqual({ fotoAntiga: 'mofo.jpg' });
    expect(repo.pacotes[0]).toMatchObject({
      situacao: 'mofou', dataMofo: '2026-11-21', tipo: 'mofo', local: 'em_cima', fotoMofoPath: 'nova.jpg',
    });
    expect(repo.olhadas.filter((item) => item.tipo === 'mofo')).toHaveLength(1);
  });

  it('editar não conformidade de pacote em observação falha', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-01', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await expect(registro.editarNaoConformidade({
      pacoteId: id, dataMofo: '2026-12-02', observacao: null, foto: null, tipo: 'outro', local: null, usuarioId: 'u', agora,
    })).rejects.toThrow('Este pacote não está como não conforme.');
  });

  it('cancelar encerramento devolve o pacote para observação', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-01', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.encerrar({ pacoteId: id, motivo: 'nao_localizado', observacao: null, usuarioId: 'u', agora });
    await registro.reabrir(id);
    expect(repo.pacotes[0]).toMatchObject({ situacao: 'em_observacao', motivo: null });
  });

  it('desfazer não conformidade devolve a foto e volta para observação', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'mofo.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-20', observacao: null, foto: new Uint8Array([1]), tipo: 'mofo', local: 'dentro', usuarioId: 'u', agora,
    });
    const resultado = await registro.desfazerNaoConformidade(id);
    expect(resultado).toEqual({ fotos: ['mofo.jpg'] });
    expect(repo.pacotes[0]).toMatchObject({ situacao: 'em_observacao', dataMofo: null, fotoMofoPath: null });
  });

  it('excluir pacote inexistente falha', async () => {
    const repo = new Memoria();
    await expect(new ControleMofoRegistro(repo, { upload: async () => 'x' }).excluir('sumiu'))
      .rejects.toThrow('Pacote não encontrado.');
  });
});
