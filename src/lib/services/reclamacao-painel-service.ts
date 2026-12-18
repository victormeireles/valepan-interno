import { ReclamacaoProducaoRepository } from '@/data/reclamacoes/ReclamacaoProducaoRepository';
import { ReclamacaoRepository } from '@/data/reclamacoes/ReclamacaoRepository';
import { hojeSaoPauloIso } from '@/domain/insumos/insumo-compra-data-offset';
import { montarReclamacaoPainel } from '@/domain/reclamacoes/reclamacao-painel';
import { periodoDoPainel } from '@/domain/reclamacoes/reclamacao-painel-periodo';
import type {
  CaixasEmbaladasSemana,
  ReclamacaoPainel,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import type { ReclamacaoListFiltro } from '@/domain/reclamacoes/reclamacao-types';

export class ReclamacaoPainelService {
  constructor(
    private readonly reclamacoes: Pick<ReclamacaoRepository, 'listParaPainel'>,
    private readonly producao: Pick<ReclamacaoProducaoRepository, 'listSemanal'>,
  ) {}

  async montar(
    filtro: ReclamacaoListFiltro,
    hoje: string = hojeSaoPauloIso(),
  ): Promise<ReclamacaoPainel> {
    const periodo = periodoDoPainel(filtro, hoje);
    const [itens, embaladas] = await Promise.all([
      this.reclamacoes.listParaPainel(filtro, periodo),
      this.lerEmbaladas(filtro, periodo),
    ]);
    return montarReclamacaoPainel({ itens, base: filtro.base, periodo, embaladas, hoje });
  }

  /** A taxa só faz sentido pela fabricação, e a produção não é separada por cliente. */
  private async lerEmbaladas(
    filtro: ReclamacaoListFiltro,
    periodo: ReclamacaoPeriodo,
  ): Promise<CaixasEmbaladasSemana[]> {
    if (filtro.base !== 'fabricacao' || filtro.clienteId) return [];
    return this.producao.listSemanal(periodo, filtro.produtoId);
  }
}

export const reclamacaoPainelService = new ReclamacaoPainelService(
  new ReclamacaoRepository(),
  new ReclamacaoProducaoRepository(),
);
