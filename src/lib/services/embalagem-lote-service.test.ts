import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_ORDEM_ETAPA_STATUS } from '@/domain/producao-etapa/ordem-etapa-status-defaults';
import { TurnoNaoCadastradoError } from '@/domain/producao-turno/producao-turno-numero';

const mockFindLoteById = vi.fn();
const mockUpdateLoteById = vi.fn();
const mockInsert = vi.fn();
const mockFindTipoById = vi.fn();
const mockFindProdutoById = vi.fn();
const mockAplicarDelta = vi.fn();
const mockFindPedidoById = vi.fn();
const mockSumQuantidadeByPedidoId = vi.fn();
const mockAssertEtapaNaoFinalizada = vi.fn();
const mockAplicarAposSalvarLote = vi.fn();
const mockAssertNumeroCadastrado = vi.fn();
const mockRegistrarSaida = vi.fn();

vi.mock('@/data/embalagem/EmbalagemLoteRepository', () => ({
  embalagemLoteRepository: {
    findById: (...args: unknown[]) => mockFindLoteById(...args),
    updateById: (...args: unknown[]) => mockUpdateLoteById(...args),
    insert: (...args: unknown[]) => mockInsert(...args),
    deleteById: vi.fn(),
    sumQuantidadeByPedidoId: (...args: unknown[]) => mockSumQuantidadeByPedidoId(...args),
  },
}));

vi.mock('@/data/estoque/EstoqueRepository', () => ({
  estoqueRepository: {
    clearEmbalagemLoteId: vi.fn(),
  },
}));

vi.mock('@/data/embalagem/PedidoEmbalagemRepository', () => ({
  pedidoEmbalagemRepository: {
    findById: (...args: unknown[]) => mockFindPedidoById(...args),
  },
}));

vi.mock('@/lib/services/products/supabase-product-service', () => ({
  SupabaseProductService: class {
    findById(...args: unknown[]) {
      return mockFindProdutoById(...args);
    }
  },
}));

vi.mock('@/lib/services/tipos-estoque-service', () => ({
  tiposEstoqueService: {
    findById: (...args: unknown[]) => mockFindTipoById(...args),
  },
}));

vi.mock('@/lib/services/estoque-service', () => ({
  estoqueService: {
    obterTipoEstoqueCliente: vi.fn(async () => null),
  },
}));

vi.mock('@/lib/services/estoque-lote-service', () => ({
  estoqueLoteService: {
    aplicarDelta: (...args: unknown[]) => mockAplicarDelta(...args),
  },
}));

vi.mock('@/lib/services/estoque-resolver-service', () => ({
  EstoqueResolverError: class EstoqueResolverError extends Error {},
}));

vi.mock('@/lib/services/saida-movimento-service', () => ({
  saidaMovimentoService: {
    registrarSaida: (...args: unknown[]) => mockRegistrarSaida(...args),
  },
}));

vi.mock('@/lib/services/etapa-finalizacao-service', () => ({
  etapaFinalizacaoService: {
    assertEtapaNaoFinalizada: (...args: unknown[]) => mockAssertEtapaNaoFinalizada(...args),
    aplicarAposSalvarLote: (...args: unknown[]) => mockAplicarAposSalvarLote(...args),
  },
}));

vi.mock('@/lib/services/insumo-consumo-embalagem-service', () => ({
  insumoConsumoEmbalagemService: {
    sincronizar: vi.fn().mockResolvedValue({ aplicado: true, avisos: [] }),
    estornar: vi.fn().mockResolvedValue({ aplicado: true, avisos: [] }),
  },
}));
vi.mock('@/lib/services/producao-turno-service', () => ({
  producaoTurnoService: {
    assertNumeroCadastrado: (...args: unknown[]) => mockAssertNumeroCadastrado(...args),
  },
}));

describe('EmbalagemLoteService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFindLoteById.mockResolvedValue({
      id: 'lote-1',
      pedidoEmbalagemId: 'pedido-1',
      tipoEstoqueId: 'tipo-1',
      produtoId: 'produto-1',
      dataPedido: '2026-06-08',
      dataFabricacao: '2026-06-08',
      quantidade: { caixas: 2, pacotes: 0, unidades: 0, kg: 0 },
      fotos: {},
      obsEmbalagem: null,
    });
    mockFindPedidoById.mockResolvedValue({
      id: 'pedido-1',
      dataProducao: '2026-08-18',
      dataFabricacaoEtiqueta: '2026-08-18',
      tipoEstoqueId: 'tipo-1',
      produtoId: 'produto-1',
      ...DEFAULT_ORDEM_ETAPA_STATUS,
    });
    mockFindTipoById.mockResolvedValue({ id: 'tipo-1', nome: 'Cliente' });
    mockFindProdutoById.mockResolvedValue({ id: 'produto-1', nome: 'Produto' });
    mockUpdateLoteById.mockResolvedValue({ id: 'lote-1' });
    mockSumQuantidadeByPedidoId.mockResolvedValue({
      caixas: 2,
      pacotes: 0,
      unidades: 0,
      kg: 0,
    });
    mockAplicarAposSalvarLote.mockResolvedValue({ id: 'pedido-1' });
    mockAssertNumeroCadastrado.mockResolvedValue(undefined);
    mockInsert.mockResolvedValue({ id: 'lote-new' });
  });

  it('rejeita atualização com todas as quantidades zeradas', async () => {
    const { embalagemLoteService } = await import('./embalagem-lote-service');

    await expect(
      embalagemLoteService.atualizarLote('lote-1', {
        quantidade: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 },
      }),
    ).rejects.toThrow(/quantidade maior que zero/i);

    expect(mockUpdateLoteById).not.toHaveBeenCalled();
    expect(mockAplicarDelta).not.toHaveBeenCalled();
  });

  it('carimba o turno do input ao criar lote', async () => {
    const { embalagemLoteService } = await import('./embalagem-lote-service');

    await embalagemLoteService.criarLotePorPedidoEmbalagem({
      pedidoEmbalagemId: 'pedido-1',
      clienteNome: 'Cliente',
      produtoNome: 'Produto',
      quantidade: { caixas: 1, pacotes: 0, unidades: 0, kg: 0 },
      turno: 1,
    });

    expect(mockAssertNumeroCadastrado).toHaveBeenCalledWith('embalagem', 1);
    expect(mockInsert).toHaveBeenCalledWith(expect.objectContaining({ turno: 1 }));
  });

  it('grava o usuário que registrou o lote', async () => {
    const { embalagemLoteService } = await import('./embalagem-lote-service');

    await embalagemLoteService.criarLotePorPedidoEmbalagem({
      pedidoEmbalagemId: 'pedido-1',
      clienteNome: 'Cliente',
      produtoNome: 'Produto',
      quantidade: { caixas: 1, pacotes: 0, unidades: 0, kg: 0 },
      turno: 1,
      criadoPor: 'usuario-1',
    });

    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({ criadoPor: 'usuario-1' }),
    );
  });

  it('não insere lote quando o turno não está cadastrado', async () => {
    mockAssertNumeroCadastrado.mockRejectedValue(new TurnoNaoCadastradoError());
    const { embalagemLoteService } = await import('./embalagem-lote-service');

    await expect(
      embalagemLoteService.criarLotePorPedidoEmbalagem({
        pedidoEmbalagemId: 'pedido-1',
        clienteNome: 'Cliente',
        produtoNome: 'Produto',
        quantidade: { caixas: 1, pacotes: 0, unidades: 0, kg: 0 },
        turno: 1,
      }),
    ).rejects.toBeInstanceOf(TurnoNaoCadastradoError);

    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('atualiza o estoque do lote da data de fabricação gravada', async () => {
    const { embalagemLoteService } = await import('./embalagem-lote-service');

    await embalagemLoteService.atualizarLote('lote-1', {
      quantidade: { caixas: 3, pacotes: 0, unidades: 0, kg: 0 },
    });

    expect(mockAplicarDelta).toHaveBeenCalledWith(expect.objectContaining({
      dataFabricacao: '2026-06-08',
      delta: { caixas: 1, pacotes: 0, unidades: 0, kg: 0 },
      origem: 'embalagem',
      embalagemLoteId: 'lote-1',
    }));
  });

  it('exclui o lote pela mesma data de fabricação', async () => {
    const { embalagemLoteService } = await import('./embalagem-lote-service');

    await embalagemLoteService.excluirLote('lote-1');

    expect(mockRegistrarSaida).toHaveBeenCalledWith(expect.objectContaining({
      dataFabricacao: '2026-06-08',
    }));
  });
});
