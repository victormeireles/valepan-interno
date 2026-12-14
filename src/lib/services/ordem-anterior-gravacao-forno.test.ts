import { describe, expect, it, vi } from 'vitest';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { decidirGravacaoForno } from './ordem-anterior-gravacao-forno';

const agora = new Date('2026-12-11T15:00:00.000Z');
const cartoes = [{ ordemProducaoId: 'ontem', marcada: true }];

function ordem(fornoFinalizada: boolean): OrdemProducaoRecord {
  return { id: 'op-1', fornoFinalizada } as OrdemProducaoRecord;
}

describe('decidirGravacaoForno', () => {
  it('perguntar devolve 409 e não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'perguntar', cartoes }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 409, body: { code: 'ordem-anterior', cartoes } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('seguir devolve 200 e não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: true,
      consulta: { avaliar: async () => ({ tipo: 'seguir' }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { seguir: true } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('gravar com etapa aberta cria', async () => {
    const criar = vi.fn(async () => ({ loteId: 'l1' }));
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { loteId: 'l1' } });
  });

  it('etapa finalizada reabre e depois cria', async () => {
    const reabrir = vi.fn(async () => undefined);
    const criar = vi.fn(async () => ({ loteId: 'l1' }));
    await decidirGravacaoForno({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir,
      criar,
    });
    expect(reabrir).toHaveBeenCalledWith('op-1', 'forno');
    expect(criar).toHaveBeenCalled();
  });

  it('falha ao reabrir não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoForno({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: async () => {
        throw new Error('falhou');
      },
      criar,
    });
    expect(resultado).toEqual({ status: 400, body: { error: 'Não deu para reabrir.' } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('consulta que falha grava na ordem aberta', async () => {
    const criar = vi.fn(async () => ({ loteId: 'l1' }));
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
      consulta: {
        avaliar: async () => {
          throw new Error('timeout');
        },
      },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { loteId: 'l1' } });
    expect(criar).toHaveBeenCalled();
  });

  it('consulta que falha na verificação só segue', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: true,
      consulta: {
        avaliar: async () => {
          throw new Error('timeout');
        },
      },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { seguir: true } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('reabriu e o lote falhou', async () => {
    const resultado = await decidirGravacaoForno({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: async () => undefined,
      criar: async () => {
        throw new Error('falhou');
      },
    });
    expect(resultado).toEqual({
      status: 500,
      body: { error: 'A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.' },
    });
  });
});
