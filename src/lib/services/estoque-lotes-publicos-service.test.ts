import { describe, expect, it, vi } from 'vitest';
import { EstoqueLotesPublicosService } from './estoque-lotes-publicos-service';

const q = (caixas: number, pacotes = 0, unidades = 0, kg = 0) => ({
  caixas,
  pacotes,
  unidades,
  kg,
});

type Linha = {
  dataFabricacao: string | null;
  quantidade: ReturnType<typeof q>;
};

function consulta(linhas: Linha[] | null) {
  const estoque = linhas ? linhas.map((linha) => ({ ...linha, quantidade: { ...linha.quantidade } })) : null;
  const resolverProdutoId = vi.fn(async () => (estoque ? 'prod-1' : null));
  const listarSaldosDoProduto = vi.fn(async () => estoque ?? []);
  const svc = new EstoqueLotesPublicosService({
    resolverProdutoId,
    listarSaldosDoProduto,
  });
  return { svc, estoque, resolverProdutoId, listarSaldosDoProduto };
}

describe('consulta pública de lotes por data de fabricação', () => {
  it('devolve encontrado sem lotes quando o produto não tem saldo', async () => {
    const { svc, listarSaldosDoProduto } = consulta([]);

    await expect(svc.consultar('Pão Francês')).resolves.toEqual({
      produto: 'Pão Francês',
      encontrado: true,
      lotes: [],
    });
    expect(listarSaldosDoProduto).toHaveBeenCalledWith('prod-1');
  });

  it('ignora saldo que não tem data de fabricação', async () => {
    const { svc } = consulta([
      { dataFabricacao: null, quantidade: q(8, 2, 1, 0.5) },
      { dataFabricacao: '', quantidade: q(3) },
    ]);

    await expect(svc.consultar('Pão Francês')).resolves.toEqual({
      produto: 'Pão Francês',
      encontrado: true,
      lotes: [],
    });
  });

  it('omite a data quando as quatro quantidades são zero ou negativas', async () => {
    const { svc } = consulta([
      { dataFabricacao: '2026-12-01', quantidade: q(0, 0, 0, 0) },
      { dataFabricacao: '2026-12-02', quantidade: q(-4, -1, 0, -0.2) },
      { dataFabricacao: '2026-12-11', quantidade: q(0, 0, 1, 0) },
    ]);

    const resultado = await svc.consultar('Pão Francês');
    expect(resultado.lotes).toEqual([
      { dataFabricacao: '2026-12-11', quantidade: q(0, 0, 1, 0) },
    ]);
  });

  it('soma duas entradas da mesma data e mantém dimensão negativa ao lado de saldo positivo', async () => {
    const { svc } = consulta([
      { dataFabricacao: '2026-12-10', quantidade: q(7, 1, 0, 0.25) },
      { dataFabricacao: '2026-12-10', quantidade: q(5, -3, 3, 0.75) },
    ]);

    const resultado = await svc.consultar('Pão Francês');
    expect(resultado.lotes).toEqual([
      { dataFabricacao: '2026-12-10', quantidade: q(12, -2, 3, 1) },
    ]);
  });

  it('devolve três datas positivas da mais antiga para a mais nova', async () => {
    const { svc } = consulta([
      { dataFabricacao: '2026-12-12', quantidade: q(4) },
      { dataFabricacao: '2026-12-01', quantidade: q(0, 0, 0, 0) },
      { dataFabricacao: '2026-12-15', quantidade: q(1, 2, 3, 0.5) },
      { dataFabricacao: '2026-12-10T00:00:00.000Z', quantidade: q(12) },
    ]);

    const resultado = await svc.consultar('  Pão Francês  ');
    expect(resultado).toEqual({
      produto: 'Pão Francês',
      encontrado: true,
      lotes: [
        { dataFabricacao: '2026-12-10', quantidade: q(12) },
        { dataFabricacao: '2026-12-12', quantidade: q(4) },
        { dataFabricacao: '2026-12-15', quantidade: q(1, 2, 3, 0.5) },
      ],
    });
  });

  it('responde encontrado false e lotes vazios quando o produto não existe', async () => {
    const { svc, listarSaldosDoProduto } = consulta(null);

    await expect(svc.consultar('Pão Inexistente')).resolves.toEqual({
      produto: 'Pão Inexistente',
      encontrado: false,
      lotes: [],
    });
    expect(listarSaldosDoProduto).not.toHaveBeenCalled();
  });

  it('é idempotente: repetir a consulta não altera o estoque nem o resultado', async () => {
    const { svc, estoque, listarSaldosDoProduto } = consulta([
      { dataFabricacao: '2026-12-12', quantidade: q(4) },
      { dataFabricacao: '2026-12-10', quantidade: q(12) },
    ]);
    const antes = estoque!.map((linha) => ({ ...linha, quantidade: { ...linha.quantidade } }));

    const primeira = await svc.consultar('Pão Francês');
    const segunda = await svc.consultar('Pão Francês');

    expect(segunda).toEqual(primeira);
    expect(estoque).toEqual(antes);
    expect(listarSaldosDoProduto).toHaveBeenCalledTimes(2);
    expect(listarSaldosDoProduto.mock.calls).toEqual([['prod-1'], ['prod-1']]);
  });
});
