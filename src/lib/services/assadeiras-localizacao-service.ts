import { ordemProducaoRepository } from '@/data/producao/OrdemProducaoRepository';
import { AssadeiraOpSaldoCalculator } from '@/domain/assadeiras-localizacao/assadeira-op-saldo-calculator';
import { AssadeirasLocalizacaoBuilder } from '@/domain/assadeiras-localizacao/assadeiras-localizacao-builder';
import type {
  AssadeiraLocalizacaoPrazos,
  AssadeiraOp,
  AssadeirasLocalizacaoCarregada,
} from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { categoriaVisibilidadeManager } from '@/domain/categorias/categoria-visibilidade-manager';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { AssadeirasLocalizacaoMapper } from '@/lib/services/assadeiras-localizacao-mapper';
import { configOperacaoService } from '@/lib/services/config-operacao-service';
import { fluxoLoteLeitura } from '@/lib/services/fluxo-lote-leitura';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';
import { addCalendarDaysISO, getTodayISOInBrazilTimezone } from '@/lib/utils/date-utils';

/** OPs mais antigas não têm mais pão em assadeira; as futuras podem ser adiantadas. */
const DIAS_ANTERIORES = 7;
const DIAS_SEGUINTES = 3;

type AssadeiraRow = {
  id: string;
  nome: string;
  cor_hex: string | null;
  quantidade: number;
  unidades_por_assadeira: number | null;
  ativo: boolean;
};

export class AssadeirasLocalizacaoService {
  constructor(
    private readonly productService = new SupabaseProductService(),
    private readonly mapper = new AssadeirasLocalizacaoMapper(),
  ) {}

  async carregar(agora = new Date()): Promise<AssadeirasLocalizacaoCarregada> {
    const [assadeiras, config, ops] = await Promise.all([
      this.listarAssadeiras(),
      configOperacaoService.getConfig(),
      this.listarOrdens(),
    ]);
    const prazos: AssadeiraLocalizacaoPrazos = {
      fornoHoras: config.tempoMaximoSemAssarHoras,
      embalagemHoras: config.tempoMaximoSemEmbalarHoras,
      fermentacaoMin: config.tempoMedioFermentacaoMin,
      resfriamentoMin: config.tempoMedioResfriamentoMin,
    };
    const calculator = new AssadeiraOpSaldoCalculator(prazos);
    const localizacao = new AssadeirasLocalizacaoBuilder(calculator).build(
      assadeiras.map((row) => ({
        id: row.id,
        nome: row.nome,
        corHex: row.cor_hex,
        quantidade: row.quantidade,
        ativo: row.ativo,
      })),
      await this.montarOps(ops, assadeiras),
      agora.getTime(),
    );
    return { ...localizacao, prazos };
  }

  private async listarOrdens() {
    const hoje = getTodayISOInBrazilTimezone();
    const datas = Array.from({ length: DIAS_ANTERIORES + DIAS_SEGUINTES + 1 }, (_, indice) =>
      addCalendarDaysISO(hoje, indice - DIAS_ANTERIORES),
    );
    const porData = await ordemProducaoRepository.listByDatasProducao(datas);
    return [...porData.values()].flat().filter((ordem) => Boolean(ordem.assadeiraId));
  }

  private async montarOps(
    ordens: Awaited<ReturnType<AssadeirasLocalizacaoService['listarOrdens']>>,
    assadeiras: AssadeiraRow[],
  ): Promise<AssadeiraOp[]> {
    const ordemIds = ordens.map((ordem) => ordem.id);
    const produtoIds = [...new Set(ordens.map((ordem) => ordem.produtoId))];
    const [fermentacao, forno, embalagem, produtos, categoriasComEmbalagem] = await Promise.all([
      fluxoLoteLeitura.listEtapaByOrdemIds('fermentacao_lotes', ordemIds),
      fluxoLoteLeitura.listEtapaByOrdemIds('forno_lotes', ordemIds),
      fluxoLoteLeitura.listEmbByOrdemIds(ordemIds),
      this.productService.findByIds(produtoIds),
      categoriaVisibilidadeManager.getIdsVisiveisEmbalagem(),
    ]);
    const produtoPorId = new Map(produtos.map((produto) => [produto.id, produto]));
    const padraoPorId = new Map(assadeiras.map((row) => [row.id, row.unidades_por_assadeira]));
    return ordens.map((ordem) =>
      this.mapper.toOp({
        ordem,
        produto: produtoPorId.get(ordem.produtoId),
        categoriasComEmbalagem: new Set(categoriasComEmbalagem),
        unidadesPadraoAssadeira: padraoPorId.get(ordem.assadeiraId) ?? null,
        fermentacao: fermentacao.get(ordem.id) ?? [],
        forno: forno.get(ordem.id) ?? [],
        embalagem: embalagem.get(ordem.id) ?? [],
      }),
    );
  }

  private async listarAssadeiras(): Promise<AssadeiraRow[]> {
    const { data, error } = await supabaseClientFactory
      .createServiceRoleClient()
      .from('assadeiras')
      .select('id, nome, cor_hex, quantidade, unidades_por_assadeira, ativo')
      .order('ordem', { ascending: true })
      .order('nome', { ascending: true });
    if (error) throw new Error(`Erro ao carregar assadeiras: ${error.message}`);
    return (data ?? []) as AssadeiraRow[];
  }
}

export const assadeirasLocalizacaoService = new AssadeirasLocalizacaoService();
