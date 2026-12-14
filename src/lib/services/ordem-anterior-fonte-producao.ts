import { embalagemLoteRepository } from '@/data/embalagem/EmbalagemLoteRepository';
import { ordemProducaoRepository } from '@/data/producao/OrdemProducaoRepository';
import { ProducaoEtapaLoteConsultaLeve } from '@/data/producao-etapa/producao-etapa-lote-consulta-leve';
import { assadeiraResolver } from '@/domain/assadeiras/assadeira-resolver';
import { loadAssadeiraCtxByProdutoId } from '@/domain/embalagem/painel-embalagem-enrichment';
import { somarQuantidades } from '@/domain/embalagem/painel-quantidade';
import type { AssadeiraMetaContext } from '@/domain/producao-etapa/etapa-meta-referencia-resolver';
import type { EtapaQuantidade } from '@/domain/producao-etapa/etapa-quantidade';
import type { Quantidade } from '@/domain/types/inventario';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';
import type {
  ApresentacaoOrdemAnterior,
  OrdemAnteriorFonte,
} from './ordem-anterior-lancamento-consulta';

type EtapaConsulta = 'forno' | 'embalagem';

type QuantidadesOrdemAnterior = {
  anterior: EtapaQuantidade;
  atualForno: EtapaQuantidade;
  embalagem: Quantidade;
};

type AssadeiraRow = { id: string; nome: string; cor_hex: string | null };

function quantidadeVazia(): QuantidadesOrdemAnterior {
  return {
    anterior: { assadeiras: 0, unidades: 0 },
    atualForno: { assadeiras: 0, unidades: 0 },
    embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 },
  };
}

async function quantidadesForno(
  ordemIds: string[],
): Promise<Map<string, QuantidadesOrdemAnterior>> {
  const fermentacao = new ProducaoEtapaLoteConsultaLeve('fermentacao_lotes');
  const forno = new ProducaoEtapaLoteConsultaLeve('forno_lotes');
  const [anterior, atualForno] = await Promise.all([
    fermentacao.somarPorOrdens(ordemIds),
    forno.somarPorOrdens(ordemIds),
  ]);
  return new Map(
    ordemIds.map((id) => [
      id,
      {
        anterior: anterior.get(id) ?? quantidadeVazia().anterior,
        atualForno: atualForno.get(id) ?? quantidadeVazia().atualForno,
        embalagem: quantidadeVazia().embalagem,
      },
    ]),
  );
}

async function quantidadesEmbalagem(
  ordemIds: string[],
): Promise<Map<string, QuantidadesOrdemAnterior>> {
  const forno = new ProducaoEtapaLoteConsultaLeve('forno_lotes');
  const [atualForno, embalagem] = await Promise.all([
    forno.somarPorOrdens(ordemIds),
    embalagemLoteRepository.listByPedidoEmbalagemIds(ordemIds),
  ]);
  return new Map(
    ordemIds.map((id) => {
      const fornoSoma = atualForno.get(id) ?? quantidadeVazia().atualForno;
      const lotes = embalagem.get(id) ?? [];
      return [
        id,
        {
          anterior: { ...fornoSoma },
          atualForno: { ...fornoSoma },
          embalagem: somarQuantidades(lotes.map((lote) => lote.quantidade)),
        },
      ];
    }),
  );
}

async function carregarAssadeiras(ids: string[]): Promise<AssadeiraRow[]> {
  if (ids.length === 0) return [];
  const supabase = supabaseClientFactory.createServiceRoleClient();
  const { data, error } = await supabase.from('assadeiras').select('id, nome, cor_hex').in('id', ids);
  if (error) throw new Error(`Erro ao buscar assadeiras: ${error.message}`);
  return (data ?? []) as AssadeiraRow[];
}

async function contextoAssadeira(ordem: OrdemProducaoRecord): Promise<AssadeiraMetaContext | null> {
  if (!ordem.assadeiraId) return null;
  const mapa = await loadAssadeiraCtxByProdutoId([ordem.produtoId]);
  return mapa.get(ordem.produtoId) ?? null;
}

async function apresentarOrdem(
  produtos: SupabaseProductService,
  ordem: OrdemProducaoRecord,
): Promise<ApresentacaoOrdemAnterior> {
  const assadeiraIds = ordem.assadeiraId ? [ordem.assadeiraId] : [];
  const [produtoLista, assadeiras, opcoes, assadeiraCtx] = await Promise.all([
    produtos.findByIds([ordem.produtoId]),
    carregarAssadeiras(assadeiraIds),
    assadeiraResolver.countOpcoesByProdutoIds([ordem.produtoId]),
    contextoAssadeira(ordem),
  ]);
  const produtoNome = new Map(produtoLista.map((produto) => [produto.id, produto.nome]));
  const assadeiraNome = new Map(assadeiras.map((item) => [item.id, item.nome]));
  const assadeiraCor = new Map(assadeiras.map((item) => [item.id, item.cor_hex ?? '']));
  return {
    produto: produtoNome.get(ordem.produtoId) ?? 'Desconhecido',
    assadeiraNome: ordem.assadeiraId ? assadeiraNome.get(ordem.assadeiraId) : undefined,
    assadeiraCorHex: ordem.assadeiraId
      ? assadeiraCor.get(ordem.assadeiraId)?.trim() || undefined
      : undefined,
    temMultiplasAssadeirasCadastradas: (opcoes.get(ordem.produtoId) ?? 0) > 1,
    assadeiraCtx,
  };
}

export class FonteProducao implements OrdemAnteriorFonte {
  private readonly produtos = new SupabaseProductService();

  constructor(private readonly etapa: EtapaConsulta) {}

  async lotesAnteriores(
    desdeIso: string,
    ateExclusiveIso: string,
  ): Promise<{ ordemProducaoId: string; produzidoEm: string }[]> {
    const tabela = this.etapa === 'forno' ? 'fermentacao_lotes' : 'forno_lotes';
    return new ProducaoEtapaLoteConsultaLeve(tabela).refsNoIntervalo(desdeIso, ateExclusiveIso);
  }

  quantidades(ordemIds: string[]): Promise<Map<string, QuantidadesOrdemAnterior>> {
    if (this.etapa === 'forno') return quantidadesForno(ordemIds);
    return quantidadesEmbalagem(ordemIds);
  }

  ordens(ids: string[]): Promise<OrdemProducaoRecord[]> {
    return ordemProducaoRepository.findByIds(ids);
  }

  apresentacao(ordem: OrdemProducaoRecord): Promise<ApresentacaoOrdemAnterior> {
    return apresentarOrdem(this.produtos, ordem);
  }
}
