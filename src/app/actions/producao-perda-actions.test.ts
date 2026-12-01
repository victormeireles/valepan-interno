import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';

const mocks = vi.hoisted(() => ({
  requireInternoModulo: vi.fn(),
  auth: vi.fn(),
  listar: vi.fn(),
  turnosDoSetor: vi.fn(),
  buscarProdutos: vi.fn(),
  criar: vi.fn(),
  atualizar: vi.fn(),
  remover: vi.fn(),
}));

vi.mock('@/lib/auth/require-interno-modulo', () => ({
  requireInternoModulo: mocks.requireInternoModulo,
}));

vi.mock('@/lib/auth', () => ({
  auth: mocks.auth,
}));

vi.mock('@/lib/services/producao-perda-service-factory', () => ({
  producaoPerdaRepository: {
    listar: mocks.listar,
    turnosDoSetor: mocks.turnosDoSetor,
    buscarProdutos: mocks.buscarProdutos,
  },
  producaoPerdaService: {
    criar: mocks.criar,
    atualizar: mocks.atualizar,
    remover: mocks.remover,
  },
}));

import {
  buscarProdutosPerda,
  carregarTurnosPerda,
  listarPerdas,
  removerPerda,
  salvarPerda,
} from './producao-perda-actions';

describe('producao-perda-actions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireInternoModulo.mockResolvedValue(undefined);
  });

  describe('listarPerdas e carregarTurnosPerda', () => {
    it.each(['invalida', 'toString', 'constructor'])(
      'rejeita etapa inválida (%s) antes de checar permissão',
      async (etapaInvalida) => {
        const etapa = etapaInvalida as unknown as ProducaoPerdaEtapa;

        await expect(listarPerdas(etapa, '2026-12-01', '2026-12-01')).rejects.toThrow(
          'Etapa inválida.',
        );
        await expect(carregarTurnosPerda(etapa)).rejects.toThrow('Etapa inválida.');

        expect(mocks.requireInternoModulo).not.toHaveBeenCalled();
        expect(mocks.listar).not.toHaveBeenCalled();
        expect(mocks.turnosDoSetor).not.toHaveBeenCalled();
      },
    );

    it('exige módulo da etapa em editar quando válida', async () => {
      mocks.listar.mockResolvedValue([]);
      mocks.turnosDoSetor.mockResolvedValue({ ok: true, turnos: [] });

      await listarPerdas('forno', '2026-12-01', '2026-12-01');
      expect(mocks.requireInternoModulo).toHaveBeenCalledWith('interno_forno', 'editar');

      await carregarTurnosPerda('embalagem');
      expect(mocks.requireInternoModulo).toHaveBeenCalledWith('interno_embalagem', 'editar');
    });
  });

  describe('buscarProdutosPerda', () => {
    it.each(['invalida', 'toString'])(
      'lança Etapa inválida. quando etapa não é própria do mapa (%s)',
      async (etapaInvalida) => {
        const etapa = etapaInvalida as unknown as ProducaoPerdaEtapa;

        await expect(buscarProdutosPerda(etapa, 'pao')).rejects.toThrow('Etapa inválida.');
        expect(mocks.requireInternoModulo).not.toHaveBeenCalled();
        expect(mocks.buscarProdutos).not.toHaveBeenCalled();
      },
    );

    it('exige permissão de embalagem e devolve [] sem consultar produtos', async () => {
      const resultado = await buscarProdutosPerda('embalagem', 'brioche');

      expect(mocks.requireInternoModulo).toHaveBeenCalledWith('interno_embalagem', 'editar');
      expect(mocks.buscarProdutos).not.toHaveBeenCalled();
      expect(resultado).toEqual([]);
    });

    it('propaga falha de permissão de embalagem antes de devolver []', async () => {
      mocks.requireInternoModulo.mockRejectedValueOnce(new Error('Sem permissão'));

      await expect(buscarProdutosPerda('embalagem', 'brioche')).rejects.toThrow('Sem permissão');
      expect(mocks.buscarProdutos).not.toHaveBeenCalled();
    });

    it.each([
      ['fermentacao', 'interno_fermentacao'],
      ['forno', 'interno_forno'],
    ] as const)('exige %s em editar e consulta buscarProdutos', async (etapa, modulo) => {
      const produtos = [{ id: 'p1', nome: 'Brioche' }];
      mocks.buscarProdutos.mockResolvedValueOnce(produtos);

      const resultado = await buscarProdutosPerda(etapa, 'bri');

      expect(mocks.requireInternoModulo).toHaveBeenCalledWith(modulo, 'editar');
      expect(mocks.buscarProdutos).toHaveBeenCalledWith('bri');
      expect(resultado).toEqual(produtos);
    });
  });

  describe('salvarPerda e removerPerda', () => {
    it.each(['invalida', 'toString', 'constructor'])(
      'usa Object.hasOwn e mantém mensagens de erro quando etapa é %s',
      async (etapaInvalida) => {
        const formData = new FormData();
        formData.set('etapa', etapaInvalida);

        const resSalvar = await salvarPerda(formData);
        expect(resSalvar).toEqual({ ok: false, mensagem: 'Erro ao salvar a perda.' });

        const resRemover = await removerPerda('id-1', etapaInvalida as unknown as ProducaoPerdaEtapa);
        expect(resRemover).toEqual({ ok: false, mensagem: 'Erro ao remover a perda.' });

        expect(mocks.requireInternoModulo).not.toHaveBeenCalled();
      },
    );
  });
});
