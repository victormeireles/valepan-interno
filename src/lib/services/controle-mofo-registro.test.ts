import { describe, expect, it } from 'vitest';
import { ControleMofoRegistro } from './controle-mofo-registro';
import { ControleMofoRegistroMemoria } from './controle-mofo-registro-memoria';

const agora = new Date('2026-12-02T15:00:00Z');

describe('ControleMofoRegistro', () => {
  it('lançar grava o pacote e a olhada de lançamento', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const id = await new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' }).lancar({
      produtoId: 'prod', dataProducao: '2026-12-02', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    expect(id).toBe('p1');
    expect(repo.pacotes[0]).toMatchObject({ horaEmbalagem: '08:15' });
    expect(repo.olhadas[0]).toMatchObject({ tipo: 'lancamento' });
  });

  it('hora ausente ou inválida não grava o pacote', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const base = {
      produtoId: 'prod', dataProducao: '2026-12-02', observacao: null, foto: null, usuarioId: 'u', agora,
    };
    await expect(registro.lancar({ ...base, horaEmbalagem: null })).rejects.toThrow('Informe a hora da embalagem.');
    await expect(registro.lancar({ ...base, horaEmbalagem: '25:00' })).rejects.toThrow('Hora inválida.');
    expect(repo.pacotes).toHaveLength(0);
  });

  it('produção futura não insere', async () => {
    const repo = new ControleMofoRegistroMemoria();
    await expect(new ControleMofoRegistro(repo, { upload: async () => 'x' }).lancar({
      produtoId: 'prod', dataProducao: '2026-12-03', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    })).rejects.toThrow('Data inválida');
    expect(repo.pacotes).toHaveLength(0);
  });

  it('mofo sem foto grava a data e foto grande não muda o pacote', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    const outro = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-30', observacao: null, foto: null, tipo: 'mofo', locais: ['em_cima'], contextoDia: null, usuarioId: 'u', agora,
    });
    expect(repo.pacotes[0]).toMatchObject({
      dataMofo: '2026-11-30', situacao: 'mofou', tipo: 'mofo', locais: ['em_cima'],
    });
    await expect(registro.mofar({
      pacoteId: outro, dataMofo: '2026-11-30', observacao: null, foto: new Uint8Array(4194305), tipo: 'outro', locais: [], contextoDia: null, usuarioId: 'u', agora,
    })).rejects.toThrow('Foto muito grande. Máximo de 4 MB.');
    expect(repo.pacotes[1]).toMatchObject({ situacao: 'em_observacao', dataMofo: null });
  });

  it('encerrar não cria data de mofo', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-02', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await registro.encerrar({ pacoteId: id, motivo: 'nao_localizado', observacao: null, usuarioId: 'u', agora });
    expect(repo.pacotes[0]).toMatchObject({ situacao: 'encerrado', dataMofo: null, motivo: 'nao_localizado' });
  });

  it('correção de 13,8 mm a 28 °C fica moderada e sem calor forte', async () => {
    const repo = new ControleMofoRegistroMemoria();
    await new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' }).corrigirClima({
      data: '2026-12-01', tempMin: 21, tempMax: 28, chuvaMm: 13.8, usuarioId: 'u',
    });
    expect(repo.clima[0]).toMatchObject({ chuvaRotulo: 'moderada', calorForte: false });
  });

  it('alterar cortes recalcula o rótulo preservando a temperatura mínima', async () => {
    const repo = new ControleMofoRegistroMemoria();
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
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'nova.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-01', observacao: 'antes', foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    const resultado = await registro.editar({
      pacoteId: id,
      produtoId: 'outro',
      dataProducao: '2026-11-30',
      observacao: 'depois',
      horaEmbalagem: '14:40',
      foto: null,
      agora,
    });
    expect(resultado).toEqual({ fotoAntiga: null });
    expect(repo.pacotes[0]).toMatchObject({
      produtoId: 'outro',
      dataProducao: '2026-11-30',
      observacao: 'depois',
      horaEmbalagem: '14:40',
    });
    expect(repo.olhadas).toHaveLength(1);
  });

  it('editar com foto nova devolve o caminho antigo', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const fotos = ['foto.jpg', 'nova.jpg'];
    const registro = new ControleMofoRegistro(repo, { upload: async () => fotos.shift() ?? 'extra.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod',
      dataProducao: '2026-12-01',
      observacao: null,
      foto: new Uint8Array([1]),
      horaEmbalagem: '08:15',
      usuarioId: 'u',
      agora,
    });
    const resultado = await registro.editar({
      pacoteId: id,
      produtoId: 'prod',
      dataProducao: '2026-12-01',
      observacao: null,
      horaEmbalagem: null,
      foto: new Uint8Array([2]),
      agora,
    });
    expect(resultado).toEqual({ fotoAntiga: 'foto.jpg' });
    expect(repo.pacotes[0]).toMatchObject({ fotoLancamentoPath: 'nova.jpg' });
  });

  it('editar data depois do mofo não grava', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-20', observacao: null, foto: null, tipo: 'aspecto_visual', locais: [], contextoDia: null, usuarioId: 'u', agora,
    });
    await expect(registro.editar({
      pacoteId: id,
      produtoId: 'prod',
      dataProducao: '2026-11-21',
      observacao: null,
      horaEmbalagem: null,
      foto: null,
      agora,
    })).rejects.toThrow('Data inválida');
    expect(repo.pacotes[0]).toMatchObject({ dataProducao: '2026-11-13' });
  });

  it('editar pacote inexistente falha', async () => {
    const repo = new ControleMofoRegistroMemoria();
    await expect(new ControleMofoRegistro(repo, { upload: async () => 'x' }).editar({
      pacoteId: 'sumiu',
      produtoId: 'prod',
      dataProducao: '2026-12-01',
      observacao: null,
      horaEmbalagem: null,
      foto: null,
      agora,
    })).rejects.toThrow('Pacote não encontrado.');
  });

  it('excluir remove o pacote, as olhadas e devolve as fotos', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const fotos = ['lanc.jpg', 'mofo.jpg'];
    const registro = new ControleMofoRegistro(repo, { upload: async () => fotos.shift() ?? 'extra.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod',
      dataProducao: '2026-11-13',
      observacao: null,
      foto: new Uint8Array([1]),
      horaEmbalagem: '08:15',
      usuarioId: 'u',
      agora,
    });
    await registro.mofar({
      pacoteId: id,
      dataMofo: '2026-11-30',
      observacao: null,
      foto: new Uint8Array([2]),
      tipo: 'mofo',
      locais: ['dentro'], contextoDia: null,
      usuarioId: 'u',
      agora,
    });
    const resultado = await registro.excluir(id);
    expect(resultado).toEqual({ fotos: ['lanc.jpg', 'mofo.jpg'] });
    expect(repo.pacotes).toHaveLength(0);
    expect(repo.olhadas).toHaveLength(0);
  });

  it('editar não conformidade troca o tipo e devolve a foto antiga', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const fotos = ['mofo.jpg', 'nova.jpg'];
    const registro = new ControleMofoRegistro(repo, { upload: async () => fotos.shift() ?? 'extra.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-20', observacao: 'seco', foto: new Uint8Array([1]), tipo: 'aspecto_visual', locais: [], contextoDia: null, usuarioId: 'u', agora,
    });
    const resultado = await registro.editarNaoConformidade({
      pacoteId: id, dataMofo: '2026-11-21', observacao: 'mofo em cima', foto: new Uint8Array([2]), tipo: 'mofo', locais: ['em_cima'], contextoDia: null, usuarioId: 'u', agora,
    });
    expect(resultado).toEqual({ fotoAntiga: 'mofo.jpg' });
    expect(repo.pacotes[0]).toMatchObject({
      situacao: 'mofou', dataMofo: '2026-11-21', tipo: 'mofo', locais: ['em_cima'], fotoMofoPath: 'nova.jpg',
    });
    expect(repo.olhadas.filter((item) => item.tipo === 'mofo')).toHaveLength(1);
  });

  it('editar não conformidade de pacote em observação falha', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-01', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await expect(registro.editarNaoConformidade({
      pacoteId: id, dataMofo: '2026-12-02', observacao: null, foto: null, tipo: 'outro', locais: [], contextoDia: null, usuarioId: 'u', agora,
    })).rejects.toThrow('Este pacote não está como não conforme.');
  });

  it('cancelar encerramento devolve o pacote para observação', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-01', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await registro.encerrar({ pacoteId: id, motivo: 'nao_localizado', observacao: null, usuarioId: 'u', agora });
    await registro.reabrir(id);
    expect(repo.pacotes[0]).toMatchObject({ situacao: 'em_observacao', motivo: null });
  });

  it('desfazer não conformidade devolve a foto e volta para observação', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'mofo.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id, dataMofo: '2026-11-20', observacao: null, foto: new Uint8Array([1]), tipo: 'mofo', locais: ['dentro'], contextoDia: null, usuarioId: 'u', agora,
    });
    const resultado = await registro.desfazerNaoConformidade(id);
    expect(resultado).toEqual({ fotos: ['mofo.jpg'] });
    expect(repo.pacotes[0]).toMatchObject({ situacao: 'em_observacao', dataMofo: null, fotoMofoPath: null });
  });

  it('guarda os lugares em ordem e a nota do dia de produção', async () => {
    const repo = new ControleMofoRegistroMemoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, horaEmbalagem: '08:15', usuarioId: 'u', agora,
    });
    await registro.mofar({
      pacoteId: id,
      dataMofo: '2026-11-20',
      observacao: 'mancha escura',
      foto: null,
      tipo: 'mofo',
      locais: ['dentro', 'em_cima'],
      contextoDia: ' obra na câmara ',
      usuarioId: 'u',
      agora,
    });
    expect(repo.pacotes[0]).toMatchObject({ locais: ['em_cima', 'dentro'] });
    expect(repo.dias).toEqual([{ data: '2026-11-13', contexto: 'obra na câmara', usuarioId: 'u' }]);
  });

  it('excluir pacote inexistente falha', async () => {
    const repo = new ControleMofoRegistroMemoria();
    await expect(new ControleMofoRegistro(repo, { upload: async () => 'x' }).excluir('sumiu'))
      .rejects.toThrow('Pacote não encontrado.');
  });
});
