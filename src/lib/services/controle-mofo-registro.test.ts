import { describe, expect, it } from 'vitest';
import { ControleMofoRegistro, type ControleMofoRepositorio } from './controle-mofo-registro';

class Memoria implements ControleMofoRepositorio {
  pacotes: Array<Record<string, unknown>> = [];
  olhadas: Array<Record<string, unknown>> = [];
  clima: Array<Record<string, unknown>> = [];
  async inserirPacote(entrada: { produtoId: string; dataProducao: string; observacao: string | null; fotoPath: string | null; criadoPor: string }) {
    const id = `p${this.pacotes.length + 1}`;
    this.pacotes.push({ id, ...entrada, situacao: 'em_observacao', dataMofo: null });
    return { id };
  }
  async inserirOlhada(entrada: { pacoteId: string; usuarioId: string; olhadoEm: string; tipo: string }) {
    this.olhadas.push(entrada);
  }
  async lerPacote(id: string) {
    const pacote = this.pacotes.find((item) => item.id === id);
    return pacote ? { id, situacao: pacote.situacao as 'em_observacao', dataProducao: String(pacote.dataProducao) } : null;
  }
  async marcarMofo(entrada: { id: string; dataMofo: string; observacao: string | null; fotoPath: string | null }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, { ...entrada, situacao: 'mofou' });
  }
  async marcarEncerrado(entrada: { id: string; motivo: string; observacao: string | null }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, { ...entrada, situacao: 'encerrado', dataMofo: null });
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
  async excluirPacote(id: string) {
    const pacote = this.pacotes.find((item) => item.id === id);
    if (!pacote) throw new Error('Pacote não encontrado.');
    const fotos = [pacote.fotoPath, pacote.fotoMofoPath].filter(
      (path): path is string => typeof path === 'string' && path.length > 0,
    );
    this.pacotes = this.pacotes.filter((item) => item.id !== id);
    this.olhadas = this.olhadas.filter((item) => item.pacoteId !== id);
    return fotos;
  }
}

class Fotos {
  removidos: string[] = [];
  falhar = false;
  async upload() {
    return 'foto.jpg';
  }
  async remove(paths: string[]) {
    if (this.falhar) throw new Error('storage');
    this.removidos.push(...paths);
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
    await registro.mofar({ pacoteId: id, dataMofo: '2026-11-30', observacao: null, foto: null, usuarioId: 'u', agora });
    expect(repo.pacotes[0]).toMatchObject({ dataMofo: '2026-11-30', situacao: 'mofou' });
    await expect(registro.mofar({
      pacoteId: outro, dataMofo: '2026-11-30', observacao: null, foto: new Uint8Array(4194305), usuarioId: 'u', agora,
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

  it('excluir apaga o pacote, as olhadas e as fotos', async () => {
    const repo = new Memoria();
    const fotos = new Fotos();
    const registro = new ControleMofoRegistro(repo, fotos);
    const id = await registro.lancar({
      produtoId: 'prod',
      dataProducao: '2026-12-02',
      observacao: null,
      foto: new Uint8Array([1]),
      usuarioId: 'u',
      agora,
    });
    await registro.excluir(id);
    expect(repo.pacotes).toHaveLength(0);
    expect(repo.olhadas).toHaveLength(0);
    expect(fotos.removidos).toEqual(['foto.jpg']);
  });

  it('excluir de pacote inexistente não mexe nas fotos', async () => {
    const repo = new Memoria();
    const fotos = new Fotos();
    await expect(new ControleMofoRegistro(repo, fotos).excluir('sumiu')).rejects.toThrow(
      'Pacote não encontrado.',
    );
    expect(fotos.removidos).toEqual([]);
  });

  it('excluir também apaga pacote que já mofou', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, new Fotos());
    const id = await registro.lancar({
      produtoId: 'prod',
      dataProducao: '2026-11-13',
      observacao: null,
      foto: null,
      usuarioId: 'u',
      agora,
    });
    await registro.mofar({
      pacoteId: id,
      dataMofo: '2026-11-30',
      observacao: null,
      foto: null,
      usuarioId: 'u',
      agora,
    });
    await registro.excluir(id);
    expect(repo.pacotes).toHaveLength(0);
  });

  it('falha ao apagar foto não desfaz a exclusão do pacote', async () => {
    const repo = new Memoria();
    const fotos = new Fotos();
    const registro = new ControleMofoRegistro(repo, fotos);
    const id = await registro.lancar({
      produtoId: 'prod',
      dataProducao: '2026-12-02',
      observacao: null,
      foto: new Uint8Array([1]),
      usuarioId: 'u',
      agora,
    });
    fotos.falhar = true;
    await registro.excluir(id);
    expect(repo.pacotes).toHaveLength(0);
  });
});
