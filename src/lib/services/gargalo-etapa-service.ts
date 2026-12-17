import { ordemProducaoRepository } from '@/data/producao/OrdemProducaoRepository';
import type { AssadeiraOp } from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { categoriaVisibilidadeManager } from '@/domain/categorias/categoria-visibilidade-manager';
import type { ConfigOperacaoSnapshot } from '@/domain/config-operacao/config-operacao-types';
import { GargaloEtapaCalculator } from '@/domain/gargalo-etapa/gargalo-etapa-calculator';
import type {
  GargaloEtapaId,
  GargaloEtapaPrazos,
  GargaloEtapaResumo,
} from '@/domain/gargalo-etapa/gargalo-etapa-types';
import { AssadeirasLocalizacaoMapper } from '@/lib/services/assadeiras-localizacao-mapper';
import { configOperacaoService } from '@/lib/services/config-operacao-service';
import { fluxoLoteLeitura } from '@/lib/services/fluxo-lote-leitura';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';

const HORA_MS = 3_600_000;

/** Latas paradas agora antes do forno ou da embalagem, de qualquer data de OP. */
export class GargaloEtapaService {
  constructor(
    private readonly productService = new SupabaseProductService(),
    private readonly mapper = new AssadeirasLocalizacaoMapper(),
    private readonly calculator = new GargaloEtapaCalculator(),
  ) {}

  async carregar(etapa: GargaloEtapaId, agora = new Date()): Promise<GargaloEtapaResumo> {
    const prazos = prazosDaEtapa(etapa, await configOperacaoService.getConfig());
    const ordemIds = await this.ordensComLoteNaJanela(etapa, prazos, agora);
    const ops = await this.montarOps(ordemIds);
    return this.calculator.calcular(etapa, ops, prazos, agora.getTime());
  }

  private async ordensComLoteNaJanela(
    etapa: GargaloEtapaId,
    prazos: GargaloEtapaPrazos,
    agora: Date,
  ): Promise<string[]> {
    const inicio = new Date(agora.getTime() - prazos.maximoHoras * HORA_MS);
    const lotes = await fluxoLoteLeitura.loadRange(inicio.toISOString(), agora.toISOString());
    const anteriores = etapa === 'forno' ? lotes.ferm : lotes.forno;
    return [...new Set(anteriores.map((lote) => lote.ordemProducaoId))];
  }

  private async montarOps(ordemIds: string[]): Promise<AssadeiraOp[]> {
    const ordens = (await ordemProducaoRepository.findByIds(ordemIds)).filter(
      (ordem) => !ordem.embalagemFinalizada,
    );
    if (ordens.length === 0) return [];
    const abertas = ordens.map((ordem) => ordem.id);
    // A OP inteira, não só a janela: a baixa começa pelo lote mais antigo.
    const [fermentacao, forno, embalagem, produtos, categorias] = await Promise.all([
      fluxoLoteLeitura.listEtapaByOrdemIds('fermentacao_lotes', abertas),
      fluxoLoteLeitura.listEtapaByOrdemIds('forno_lotes', abertas),
      fluxoLoteLeitura.listEmbByOrdemIds(abertas),
      this.productService.findByIds([...new Set(ordens.map((ordem) => ordem.produtoId))]),
      categoriaVisibilidadeManager.getIdsVisiveisEmbalagem(),
    ]);
    const produtoPorId = new Map(produtos.map((produto) => [produto.id, produto]));
    const categoriasComEmbalagem = new Set(categorias);
    return ordens.map((ordem) =>
      this.mapper.toOp({
        ordem,
        produto: produtoPorId.get(ordem.produtoId),
        categoriasComEmbalagem,
        unidadesPadraoAssadeira: null,
        fermentacao: fermentacao.get(ordem.id) ?? [],
        forno: forno.get(ordem.id) ?? [],
        embalagem: embalagem.get(ordem.id) ?? [],
      }),
    );
  }
}

function prazosDaEtapa(
  etapa: GargaloEtapaId,
  config: ConfigOperacaoSnapshot,
): GargaloEtapaPrazos {
  return etapa === 'forno'
    ? {
        prontoMin: config.tempoMedioFermentacaoMin,
        maximoHoras: config.tempoMaximoSemAssarHoras,
      }
    : {
        prontoMin: config.tempoMedioResfriamentoMin,
        maximoHoras: config.tempoMaximoSemEmbalarHoras,
      };
}

export const gargaloEtapaService = new GargaloEtapaService();
