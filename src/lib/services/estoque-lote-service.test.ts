import { describe, expect, it, vi } from 'vitest';
import type { AplicarMovimentosEstoqueLoteInput } from '@/data/estoque/EstoqueSaldoLoteRepository';
import { EstoqueLoteService } from './estoque-lote-service';

const q = (caixas: number) => ({ caixas, pacotes: 0, unidades: 0, kg: 0 });

function service(parcial: {
  saldo?: ReturnType<typeof q>;
  lotes?: { dataFabricacao: string; numeroLote: number; quantidade: ReturnType<typeof q> }[];
}) {
  const aplicar = vi.fn(async (_input: AplicarMovimentosEstoqueLoteInput) => ({
    saldo: q(0),
    movimentoIds: ['m1'],
  }));
  const listar = vi.fn(async () => parcial.lotes ?? []);
  const svc = new EstoqueLoteService({
    aplicar,
    listar,
    resolverTipo: async () => 'tipo-1',
    resolverProduto: async () => 'prod-1',
    saldoAtual: async () => parcial.saldo ?? q(0),
  });
  return { svc, aplicar };
}

describe('EstoqueLoteService', () => {
  it('saída com data grava o número calculado e não mexe em outro lote', async () => {
    const { svc, aplicar } = service({ saldo: q(10) });
    await svc.aplicarDelta({
      cliente: 'Padaria',
      produto: 'Brioche',
      delta: q(-2),
      origem: 'saida',
      allowNegative: true,
      dataFabricacao: '2026-06-08',
    });
    expect(aplicar).toHaveBeenCalledWith(expect.objectContaining({
      tipoEstoqueId: 'tipo-1',
      produtoId: 'prod-1',
      movimentos: [
        expect.objectContaining({
          delta: q(-2),
          dataFabricacao: '2026-06-08',
          numeroLote: 159,
          origem: 'saida',
        }),
      ],
    }));
  });

  it('saída sem data envia o movimento sem lote', async () => {
    const { svc, aplicar } = service({ saldo: q(4) });
    await svc.aplicarDelta({
      cliente: 'Padaria',
      produto: 'Brioche',
      delta: q(-4),
      origem: 'saida',
      allowNegative: true,
    });
    expect(aplicar.mock.calls[0][0].movimentos[0]).toMatchObject({
      dataFabricacao: null,
      numeroLote: null,
      delta: q(-4),
    });
  });

  it('envia o delta que de fato cabe no total quando não pode negativar', async () => {
    const { svc, aplicar } = service({ saldo: q(2) });
    await svc.aplicarDelta({
      cliente: 'Padaria',
      produto: 'Brioche',
      delta: q(-5),
      origem: 'embalagem',
      allowNegative: false,
      dataFabricacao: '2026-06-08',
    });
    expect(aplicar.mock.calls[0][0].movimentos[0].delta).toEqual(q(-2));
  });

  it('contagem que não muda nada não chama a função', async () => {
    const { svc, aplicar } = service({
      saldo: q(2),
      lotes: [{ dataFabricacao: '2026-06-08', numeroLote: 159, quantidade: q(2) }],
    });
    await svc.registrarContagem({
      cliente: 'Padaria',
      produto: 'Brioche',
      linhas: [{ dataFabricacao: '2026-06-08', quantidade: q(2) }],
    });
    expect(aplicar).not.toHaveBeenCalled();
  });

  it('contagem manda o plano com origem ajuste_manual', async () => {
    const { svc, aplicar } = service({
      saldo: q(7),
      lotes: [{ dataFabricacao: '2026-06-08', numeroLote: 159, quantidade: q(2) }],
    });
    aplicar.mockResolvedValueOnce({ saldo: q(1), movimentoIds: ['a', 'b'] });
    await svc.registrarContagem({
      cliente: 'Padaria',
      produto: 'Brioche',
      linhas: [{ dataFabricacao: '2026-06-08', quantidade: q(1) }],
    });
    const movimentos = aplicar.mock.calls[0][0].movimentos;
    expect(movimentos.every((m: { origem: string }) => m.origem === 'ajuste_manual')).toBe(true);
    expect(movimentos.map((m: { dataFabricacao: string | null }) => m.dataFabricacao)).toEqual([
      '2026-06-08',
      null,
    ]);
  });
});
