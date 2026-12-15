import { EstoqueSaldoLoteRepository } from '@/data/estoque/EstoqueSaldoLoteRepository';
import {
  ConsultaLotesPorData,
  type EntradaSaldoLote,
  type LotePublico,
} from '@/domain/estoque/consulta-lotes-por-data';
import {
  EstoqueResolverError,
  estoqueResolverService,
} from './estoque-resolver-service';

export type ResultadoConsultaLotes = {
  produto: string;
  encontrado: boolean;
  lotes: LotePublico[];
};

export type ConsultaLotesGateway = {
  resolverProdutoId(nome: string): Promise<string | null>;
  listarSaldosDoProduto(produtoId: string): Promise<EntradaSaldoLote[]>;
};

export class EstoqueLotesPublicosService {
  constructor(
    private readonly gateway: ConsultaLotesGateway,
    private readonly consulta = new ConsultaLotesPorData(),
  ) {}

  async consultar(produto: string): Promise<ResultadoConsultaLotes> {
    const nome = produto.trim();
    const produtoId = await this.gateway.resolverProdutoId(nome);
    if (!produtoId) {
      return { produto: nome, encontrado: false, lotes: [] };
    }

    const linhas = await this.gateway.listarSaldosDoProduto(produtoId);
    return {
      produto: nome,
      encontrado: true,
      lotes: this.consulta.agrupar(linhas),
    };
  }
}

async function resolverProdutoExistente(nome: string): Promise<string | null> {
  try {
    return await estoqueResolverService.resolveProdutoId(nome);
  } catch (error) {
    if (error instanceof EstoqueResolverError) return null;
    throw error;
  }
}

const saldoLoteRepository = new EstoqueSaldoLoteRepository();

export const estoqueLotesPublicosService = new EstoqueLotesPublicosService({
  resolverProdutoId: resolverProdutoExistente,
  listarSaldosDoProduto: (produtoId) => saldoLoteRepository.listarPorProduto(produtoId),
});
