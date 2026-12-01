import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ProducaoPerdaRegistro,
  ProducaoPerdaRepositoryPort,
} from '@/data/producao-perda/ProducaoPerdaRepository';
import {
  ProducaoPerdaService,
  type AtualizarPerdaComando,
  type CriarPerdaComando,
  type ProducaoPerdaFotoGateway,
} from './producao-perda-service';

const TURNO_ID = '11111111-1111-1111-1111-111111111111';
const PRODUTO_ID = '22222222-2222-2222-2222-222222222222';
const REGISTRO_ID = '33333333-3333-3333-3333-333333333333';

function registroBase(sobrescrever: Partial<ProducaoPerdaRegistro> = {}): ProducaoPerdaRegistro {
  return {
    id: REGISTRO_ID,
    etapa: 'fermentacao',
    data: '2026-12-01',
    turnoId: TURNO_ID,
    turnoNome: 'Manhã',
    produtoId: PRODUTO_ID,
    produtoNome: 'Pão',
    quantidade: 5,
    observacao: null,
    fotoUrl: 'https://foto/antiga',
    fotoId: 'foto-antiga',
    fotoUploadedAt: '2026-12-01T10:00:00.000Z',
    criadoPorNome: 'Ana',
    createdAt: '2026-12-01T10:00:00.000Z',
    ...sobrescrever,
  };
}

function criarRepositorioFalso() {
  return {
    listar: vi.fn(),
    turnosDoSetor: vi.fn(),
    produtoEstaAtivo: vi.fn(),
    buscarProdutos: vi.fn(),
    buscarPorId: vi.fn(),
    inserir: vi.fn(),
    atualizar: vi.fn(),
    excluir: vi.fn(),
  } satisfies Record<keyof ProducaoPerdaRepositoryPort, ReturnType<typeof vi.fn>>;
}

const comandoCriar: CriarPerdaComando = {
  etapa: 'fermentacao',
  data: '2026-12-01',
  hoje: '2026-12-01',
  turnoId: TURNO_ID,
  produtoId: PRODUTO_ID,
  quantidadeTexto: '5',
  observacao: '',
  fotoNova: { bytes: Buffer.from('x'), mimeType: 'image/jpeg' },
  criadoPor: 'usuario-1',
};

const comandoAtualizar: AtualizarPerdaComando = { ...comandoCriar, id: REGISTRO_ID, fotoNova: null };

describe('ProducaoPerdaService', () => {
  const ordem: string[] = [];
  let repositorio: ReturnType<typeof criarRepositorioFalso>;
  let upload: ReturnType<typeof vi.fn>;
  let remove: ReturnType<typeof vi.fn>;
  let servico: ProducaoPerdaService;

  beforeEach(() => {
    ordem.length = 0;
    repositorio = criarRepositorioFalso();
    repositorio.turnosDoSetor.mockResolvedValue({
      ok: true,
      turnos: [{ id: TURNO_ID, nome: 'Manhã' }],
    });
    repositorio.produtoEstaAtivo.mockResolvedValue(true);
    repositorio.buscarPorId.mockResolvedValue(registroBase());
    repositorio.inserir.mockImplementation(async () => {
      ordem.push('inserir');
      return registroBase();
    });
    repositorio.atualizar.mockImplementation(async () => {
      ordem.push('atualizar');
      return registroBase();
    });
    repositorio.excluir.mockResolvedValue(undefined);
    upload = vi.fn(async () => {
      ordem.push('upload');
      return { fotoUrl: 'https://foto/nova', fotoId: 'foto-nova' };
    });
    remove = vi.fn(async (fotoId: string) => {
      ordem.push(`remove:${fotoId}`);
    });
    const fotos = { upload, remove } as unknown as ProducaoPerdaFotoGateway;
    servico = new ProducaoPerdaService(
      repositorio as unknown as ProducaoPerdaRepositoryPort,
      fotos,
    );
  });

  describe('criar', () => {
    it('envia a foto antes de inserir e devolve o registro', async () => {
      const resultado = await servico.criar(comandoCriar);

      expect(ordem).toEqual(['upload', 'inserir']);
      expect(resultado).toEqual({ ok: true, operacao: 'criada', registro: registroBase() });
      const uploadChamado = upload.mock.calls[0][0];
      expect(uploadChamado.registroId).toMatch(/^[0-9a-f-]{36}$/);
      expect(repositorio.inserir.mock.calls[0][0]).toMatchObject({
        id: uploadChamado.registroId,
        fotoId: 'foto-nova',
        quantidade: 5,
        criadoPor: 'usuario-1',
      });
    });

    it('remove a foto nova e devolve erro quando inserir lança', async () => {
      repositorio.inserir.mockRejectedValue(new Error('falhou'));

      const resultado = await servico.criar(comandoCriar);

      expect(resultado).toEqual({ ok: false, mensagem: 'Erro ao salvar a perda.' });
      expect(remove).toHaveBeenCalledWith('foto-nova');
    });

    it('não insere quando o upload lança', async () => {
      upload.mockRejectedValue(new Error('drive fora'));

      const resultado = await servico.criar(comandoCriar);

      expect(resultado).toEqual({ ok: false, mensagem: 'Erro ao enviar a foto.' });
      expect(repositorio.inserir).not.toHaveBeenCalled();
    });

    it('devolve a mensagem de cadastro quando o setor é duplicado e não envia foto', async () => {
      repositorio.turnosDoSetor.mockResolvedValue({
        ok: false,
        mensagem: 'Cadastre o setor Produção em Pessoas para lançar perdas.',
      });

      const resultado = await servico.criar(comandoCriar);

      expect(resultado).toEqual({
        ok: false,
        mensagem: 'Cadastre o setor Produção em Pessoas para lançar perdas.',
      });
      expect(upload).not.toHaveBeenCalled();
    });

    it('devolve erro quando o setor não tem turno ativo', async () => {
      repositorio.turnosDoSetor.mockResolvedValue({ ok: true, turnos: [] });

      const resultado = await servico.criar(comandoCriar);

      expect(resultado).toEqual({ ok: false, mensagem: 'Nenhum turno ativo neste setor.' });
      expect(upload).not.toHaveBeenCalled();
    });

    it('não envia foto quando a validação falha', async () => {
      const resultado = await servico.criar({ ...comandoCriar, quantidadeTexto: '' });

      expect(resultado).toEqual({ ok: false, mensagem: 'Informe a quantidade.' });
      expect(upload).not.toHaveBeenCalled();
    });

    it('exige foto ao criar', async () => {
      const resultado = await servico.criar({ ...comandoCriar, fotoNova: null });

      expect(resultado).toEqual({ ok: false, mensagem: 'A foto é obrigatória.' });
      expect(upload).not.toHaveBeenCalled();
    });
  });

  describe('atualizar', () => {
    it('sem foto nova não envia foto e mantém a foto do registro', async () => {
      const resultado = await servico.atualizar(comandoAtualizar);

      expect(upload).not.toHaveBeenCalled();
      expect(remove).not.toHaveBeenCalled();
      expect(resultado).toMatchObject({ ok: true, operacao: 'atualizada' });
      expect(repositorio.atualizar.mock.calls[0][1]).toMatchObject({
        fotoUrl: 'https://foto/antiga',
        fotoId: 'foto-antiga',
        fotoUploadedAt: '2026-12-01T10:00:00.000Z',
      });
    });

    it('com foto nova só remove a antiga depois de atualizar', async () => {
      const resultado = await servico.atualizar({
        ...comandoAtualizar,
        fotoNova: { bytes: Buffer.from('y'), mimeType: 'image/png' },
      });

      expect(ordem).toEqual(['upload', 'atualizar', 'remove:foto-antiga']);
      expect(resultado).toMatchObject({ ok: true, operacao: 'atualizada' });
      expect(upload.mock.calls[0][0].registroId).toBe(REGISTRO_ID);
      expect(repositorio.atualizar.mock.calls[0][1]).toMatchObject({ fotoId: 'foto-nova' });
    });

    it('remove a foto nova e preserva a antiga quando atualizar lança', async () => {
      repositorio.atualizar.mockRejectedValue(new Error('falhou'));

      const resultado = await servico.atualizar({
        ...comandoAtualizar,
        fotoNova: { bytes: Buffer.from('y'), mimeType: 'image/png' },
      });

      expect(resultado).toEqual({ ok: false, mensagem: 'Erro ao salvar a perda.' });
      expect(remove).toHaveBeenCalledTimes(1);
      expect(remove).toHaveBeenCalledWith('foto-nova');
    });

    it('ignora falha ao remover a foto antiga', async () => {
      remove.mockRejectedValue(new Error('drive fora'));

      const resultado = await servico.atualizar({
        ...comandoAtualizar,
        fotoNova: { bytes: Buffer.from('y'), mimeType: 'image/png' },
      });

      expect(resultado).toMatchObject({ ok: true, operacao: 'atualizada' });
    });

    it('devolve erro de salvar quando o registro tem outra etapa', async () => {
      repositorio.buscarPorId.mockResolvedValue(registroBase({ etapa: 'forno' }));

      const resultado = await servico.atualizar({
        ...comandoAtualizar,
        fotoNova: { bytes: Buffer.from('y'), mimeType: 'image/png' },
      });

      expect(resultado).toEqual({ ok: false, mensagem: 'Erro ao salvar a perda.' });
      expect(upload).not.toHaveBeenCalled();
      expect(repositorio.atualizar).not.toHaveBeenCalled();
    });

    it('devolve erro de salvar quando o registro não existe', async () => {
      repositorio.buscarPorId.mockResolvedValue(null);

      const resultado = await servico.atualizar(comandoAtualizar);

      expect(resultado).toEqual({ ok: false, mensagem: 'Erro ao salvar a perda.' });
    });
  });

  describe('remover', () => {
    it('apaga a linha e depois a foto', async () => {
      repositorio.excluir.mockImplementation(async () => {
        ordem.push('excluir');
      });

      const resultado = await servico.remover(REGISTRO_ID, 'fermentacao');

      expect(resultado).toEqual({ ok: true });
      expect(ordem).toEqual(['excluir', 'remove:foto-antiga']);
    });

    it('devolve erro e preserva a foto quando apagar a linha falha', async () => {
      repositorio.excluir.mockRejectedValue(new Error('falhou'));

      const resultado = await servico.remover(REGISTRO_ID, 'fermentacao');

      expect(resultado).toEqual({ ok: false, mensagem: 'Erro ao remover a perda.' });
      expect(remove).not.toHaveBeenCalled();
    });

    it('devolve ok quando a linha some e a remoção da foto lança', async () => {
      remove.mockRejectedValue(new Error('drive fora'));

      const resultado = await servico.remover(REGISTRO_ID, 'fermentacao');

      expect(resultado).toEqual({ ok: true });
    });

    it('devolve erro de remover quando a etapa do registro é outra', async () => {
      const resultado = await servico.remover(REGISTRO_ID, 'embalagem');

      expect(resultado).toEqual({ ok: false, mensagem: 'Erro ao remover a perda.' });
      expect(repositorio.excluir).not.toHaveBeenCalled();
    });
  });
});
