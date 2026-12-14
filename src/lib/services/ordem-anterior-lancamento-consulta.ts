import { embalagemLoteRepository } from '@/data/embalagem/EmbalagemLoteRepository';
import { ordemProducaoRepository } from '@/data/producao/OrdemProducaoRepository';
import { fermentacaoLoteRepository } from '@/data/producao-etapa/FermentacaoLoteRepository';
import { fornoLoteRepository } from '@/data/producao-etapa/FornoLoteRepository';
import { assadeiraResolver } from '@/domain/assadeiras/assadeira-resolver';
import { loadAssadeiraCtxByProdutoId } from '@/domain/embalagem/painel-embalagem-enrichment';
import {
  derivarUnidadePrincipal,
  resolverExibicaoCardEmbalagem,
  somarQuantidades,
} from '@/domain/embalagem/painel-quantidade';
import {
  OrdemAnteriorAcao,
  OrdemAnteriorLancamento,
  OrdemAnteriorRealizado,
  type OrdemAnteriorCartao,
  type OrdemAnteriorEntrada,
} from '@/domain/producao-etapa/ordem-anterior-lancamento';
import type { AssadeiraMetaContext } from '@/domain/producao-etapa/etapa-meta-referencia-resolver';
import {
  derivarEscalarEtapa,
  resolveModoQuantidadeEtapa,
  somarLotesEtapa,
  type EtapaQuantidade,
} from '@/domain/producao-etapa/etapa-quantidade';
import type { Quantidade } from '@/domain/types/inventario';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';
import { metaEmbalagemDoCartao, metaFornoDoCartao } from './ordem-anterior-meta-cartao';

const JANELA_MS = 6 * 60 * 60 * 1000;

type EtapaConsulta = 'forno' | 'embalagem';

type LoteAnteriorRef = {
  ordemProducaoId: string;
  produzidoEm: string;
};

type QuantidadesOrdemAnterior = {
  anterior: EtapaQuantidade;
  atualForno: EtapaQuantidade;
  embalagem: Quantidade;
};

export type ApresentacaoOrdemAnterior = {
  produto: string;
  assadeiraNome?: string;
  assadeiraCorHex?: string;
  temMultiplasAssadeirasCadastradas: boolean;
  assadeiraCtx: AssadeiraMetaContext | null;
};

export type OrdemAnteriorFonte = {
  lotesAnteriores(desdeIso: string, ateExclusiveIso: string): Promise<LoteAnteriorRef[]>;
  quantidades(ordemIds: string[]): Promise<Map<string, QuantidadesOrdemAnterior>>;
  ordens(ids: string[]): Promise<OrdemProducaoRecord[]>;
  apresentacao(ordem: OrdemProducaoRecord): Promise<ApresentacaoOrdemAnterior>;
};

export type AvaliarOrdemAnteriorConsulta = {
  etapa: EtapaConsulta;
  ordem: OrdemProducaoRecord;
  agora: Date;
  destinoConfirmado: boolean;
  somenteVerificar: boolean;
};

export type ResultadoOrdemAnteriorConsulta =
  | { tipo: 'perguntar'; cartoes: OrdemAnteriorCartao[] }
  | { tipo: 'seguir' }
  | { tipo: 'gravar' };

type MedidasEntrada = Pick<
  OrdemAnteriorEntrada,
  'produzido' | 'meta' | 'unidade' | 'realizadoAnterior' | 'realizadoAtual' | 'finalizada'
>;

type FonteDaEtapa = (etapa: EtapaConsulta) => OrdemAnteriorFonte;

type AssadeiraRow = { id: string; nome: string; cor_hex: string | null };

function resolverFonte(
  origem: OrdemAnteriorFonte | FonteDaEtapa,
  etapa: EtapaConsulta,
): OrdemAnteriorFonte {
  if (typeof origem === 'function') return origem(etapa);
  return origem;
}

function janelaIso(agora: Date): { desde: string; ate: string } {
  return {
    desde: new Date(agora.getTime() - JANELA_MS).toISOString(),
    ate: new Date(agora.getTime() + 1).toISOString(),
  };
}

function idsDaConsulta(lotes: LoteAnteriorRef[], ordemId: string): string[] {
  const ids = lotes.map((lote) => lote.ordemProducaoId);
  return [...new Set([ordemId, ...ids].filter(Boolean))];
}

function ultimoLotePorOrdem(lotes: LoteAnteriorRef[]): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const lote of lotes) {
    const atual = mapa.get(lote.ordemProducaoId);
    if (!atual || Date.parse(lote.produzidoEm) > Date.parse(atual)) {
      mapa.set(lote.ordemProducaoId, lote.produzidoEm);
    }
  }
  return mapa;
}

function quantidadeVazia(): QuantidadesOrdemAnterior {
  return {
    anterior: { assadeiras: 0, unidades: 0 },
    atualForno: { assadeiras: 0, unidades: 0 },
    embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 },
  };
}

function resultadoDaAcao(
  cartoes: OrdemAnteriorCartao[],
  input: Pick<AvaliarOrdemAnteriorConsulta, 'destinoConfirmado' | 'somenteVerificar'>,
): ResultadoOrdemAnteriorConsulta {
  const tipo = new OrdemAnteriorAcao().decidir({
    cartoes,
    destinoConfirmado: input.destinoConfirmado,
    somenteVerificar: input.somenteVerificar,
  });
  if (tipo === 'perguntar') return { tipo, cartoes };
  return { tipo };
}

function medidasForno(ordem: OrdemProducaoRecord, qtd: QuantidadesOrdemAnterior): MedidasEntrada {
  const modo = resolveModoQuantidadeEtapa(ordem.assadeiraId);
  const pedido = { assadeiras: ordem.assadeiras, unidades: ordem.quantidade.unidades };
  const escalar = derivarEscalarEtapa(pedido, qtd.atualForno, modo);
  const realizado = new OrdemAnteriorRealizado().forno(modo, qtd.anterior, qtd.atualForno);
  return {
    produzido: escalar.produzido,
    meta: metaFornoDoCartao(ordem),
    unidade: escalar.unidade,
    realizadoAnterior: realizado.anterior,
    realizadoAtual: realizado.atual,
    finalizada: ordem.fornoFinalizada,
  };
}

function medidasEmbalagem(
  ordem: OrdemProducaoRecord,
  qtd: QuantidadesOrdemAnterior,
  assadeiraCtx: AssadeiraMetaContext | null,
): MedidasEntrada {
  const produzido = somarQuantidades([qtd.embalagem]);
  const pedidoUnidade = derivarUnidadePrincipal(ordem.quantidade);
  const produzidoUnidade = derivarUnidadePrincipal(produzido);
  const exibicao = resolverExibicaoCardEmbalagem({
    pedido: ordem.quantidade,
    produzido,
    unidadePrincipal: pedidoUnidade.unidade,
    produzidoScalar: produzidoUnidade.valor,
    aProduzir: pedidoUnidade.valor,
  });
  const realizado = new OrdemAnteriorRealizado().embalagem({
    assadeiraCtx,
    fornoAssadeiras: qtd.atualForno.assadeiras,
    fornoUnidades: qtd.atualForno.unidades,
    caixasEmbaladas: produzido.caixas,
    unidadesEmbaladas: produzido.unidades,
  });
  return {
    produzido: exibicao.produzido,
    meta: metaEmbalagemDoCartao(ordem, assadeiraCtx, exibicao.unidade, exibicao.meta),
    unidade: exibicao.unidade,
    realizadoAnterior: realizado.anterior,
    realizadoAtual: realizado.atual,
    finalizada: ordem.embalagemFinalizada,
  };
}

function identidadeEntrada(
  ordem: OrdemProducaoRecord,
  apresentacao: ApresentacaoOrdemAnterior,
  ultimoLoteAnteriorEm: string | null,
): Omit<OrdemAnteriorEntrada, keyof MedidasEntrada> {
  return {
    ordemProducaoId: ordem.id,
    dataProducao: ordem.dataProducao,
    ordemPlanejamento: ordem.ordemPlanejamento,
    produtoId: ordem.produtoId,
    assadeiraId: ordem.assadeiraId || null,
    tipoEstoqueId: ordem.tipoEstoqueId,
    produto: apresentacao.produto,
    ultimoLoteAnteriorEm,
    assadeiraNome: apresentacao.assadeiraNome,
    temMultiplasAssadeirasCadastradas: apresentacao.temMultiplasAssadeirasCadastradas,
    assadeiraCorHex: apresentacao.assadeiraCorHex,
  };
}

async function montarEntrada(
  fonte: OrdemAnteriorFonte,
  etapa: EtapaConsulta,
  ordem: OrdemProducaoRecord,
  qtd: QuantidadesOrdemAnterior,
  ultimoLoteAnteriorEm: string | null,
): Promise<OrdemAnteriorEntrada> {
  const apresentacao = await fonte.apresentacao(ordem);
  const medidas = etapa === 'forno'
    ? medidasForno(ordem, qtd)
    : medidasEmbalagem(ordem, qtd, apresentacao.assadeiraCtx);
  return { ...identidadeEntrada(ordem, apresentacao, ultimoLoteAnteriorEm), ...medidas };
}

function selecionarOrdens(
  ids: string[],
  registros: OrdemProducaoRecord[],
  aberta: OrdemProducaoRecord,
): OrdemProducaoRecord[] {
  const porId = new Map(registros.map((ordem) => [ordem.id, ordem]));
  porId.set(aberta.id, aberta);
  return ids.flatMap((id) => {
    const ordem = porId.get(id);
    return ordem ? [ordem] : [];
  });
}

function exigirAberta(entradas: OrdemAnteriorEntrada[], ordemId: string): OrdemAnteriorEntrada {
  const aberta = entradas.find((entrada) => entrada.ordemProducaoId === ordemId);
  if (!aberta) throw new Error('Ordem aberta ausente na consulta.');
  return aberta;
}

function mapaQuantidades(
  ids: string[],
  montar: (id: string) => QuantidadesOrdemAnterior,
): Map<string, QuantidadesOrdemAnterior> {
  return new Map(ids.map((id) => [id, montar(id)]));
}

async function quantidadesForno(ordemIds: string[]): Promise<Map<string, QuantidadesOrdemAnterior>> {
  const [fermentacao, forno] = await Promise.all([
    fermentacaoLoteRepository.listByOrdemProducaoIds(ordemIds),
    fornoLoteRepository.listByOrdemProducaoIds(ordemIds),
  ]);
  return mapaQuantidades(ordemIds, (id) => ({
    anterior: somarLotesEtapa(fermentacao.get(id) ?? []),
    atualForno: somarLotesEtapa(forno.get(id) ?? []),
    embalagem: quantidadeVazia().embalagem,
  }));
}

async function quantidadesEmbalagem(
  ordemIds: string[],
): Promise<Map<string, QuantidadesOrdemAnterior>> {
  const [forno, embalagem] = await Promise.all([
    fornoLoteRepository.listByOrdemProducaoIds(ordemIds),
    embalagemLoteRepository.listByPedidoEmbalagemIds(ordemIds),
  ]);
  return mapaQuantidades(ordemIds, (id) => {
    const fornoSoma = somarLotesEtapa(forno.get(id) ?? []);
    const lotes = embalagem.get(id) ?? [];
    return {
      anterior: { ...fornoSoma },
      atualForno: { ...fornoSoma },
      embalagem: somarQuantidades(lotes.map((lote) => lote.quantidade)),
    };
  });
}

async function contextoAssadeira(ordem: OrdemProducaoRecord): Promise<AssadeiraMetaContext | null> {
  if (!ordem.assadeiraId) return null;
  const mapa = await loadAssadeiraCtxByProdutoId([ordem.produtoId]);
  return mapa.get(ordem.produtoId) ?? null;
}

async function carregarAssadeiras(ids: string[]): Promise<AssadeiraRow[]> {
  if (ids.length === 0) return [];
  const supabase = supabaseClientFactory.createServiceRoleClient();
  const { data, error } = await supabase.from('assadeiras').select('id, nome, cor_hex').in('id', ids);
  if (error) throw new Error(`Erro ao buscar assadeiras: ${error.message}`);
  return (data ?? []) as AssadeiraRow[];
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
    assadeiraCorHex: ordem.assadeiraId ? assadeiraCor.get(ordem.assadeiraId)?.trim() || undefined : undefined,
    temMultiplasAssadeirasCadastradas: (opcoes.get(ordem.produtoId) ?? 0) > 1,
    assadeiraCtx,
  };
}

class FonteProducao implements OrdemAnteriorFonte {
  private readonly produtos = new SupabaseProductService();

  constructor(private readonly etapa: EtapaConsulta) {}

  async lotesAnteriores(desdeIso: string, ateExclusiveIso: string): Promise<LoteAnteriorRef[]> {
    const lotes = await this.listarJanela(desdeIso, ateExclusiveIso);
    return lotes.map((lote) => ({
      ordemProducaoId: lote.ordemProducaoId,
      produzidoEm: lote.produzidoEm,
    }));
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

  private listarJanela(desdeIso: string, ateExclusiveIso: string) {
    if (this.etapa === 'forno') {
      return fermentacaoLoteRepository.listByProduzidoEmRange(desdeIso, ateExclusiveIso);
    }
    return fornoLoteRepository.listByProduzidoEmRange(desdeIso, ateExclusiveIso);
  }
}

export class OrdemAnteriorLancamentoConsulta {
  constructor(
    private readonly origem: OrdemAnteriorFonte | FonteDaEtapa = (etapa) => new FonteProducao(etapa),
  ) {}

  async avaliar(input: AvaliarOrdemAnteriorConsulta): Promise<ResultadoOrdemAnteriorConsulta> {
    if (input.destinoConfirmado) return resultadoDaAcao([], input);
    return this.consultar(resolverFonte(this.origem, input.etapa), input);
  }

  private async consultar(
    fonte: OrdemAnteriorFonte,
    input: AvaliarOrdemAnteriorConsulta,
  ): Promise<ResultadoOrdemAnteriorConsulta> {
    const janela = janelaIso(input.agora);
    const lotes = await fonte.lotesAnteriores(janela.desde, janela.ate);
    const ids = idsDaConsulta(lotes, input.ordem.id);
    const entradas = await this.lerEntradas(fonte, input, ids, lotes);
    const cartoes = new OrdemAnteriorLancamento().avaliar({
      etapa: input.etapa,
      agora: input.agora,
      aberta: exigirAberta(entradas, input.ordem.id),
      candidatas: entradas,
    });
    return resultadoDaAcao(cartoes, input);
  }

  private async lerEntradas(
    fonte: OrdemAnteriorFonte,
    input: AvaliarOrdemAnteriorConsulta,
    ids: string[],
    lotes: LoteAnteriorRef[],
  ): Promise<OrdemAnteriorEntrada[]> {
    const [ordens, quantidades] = await Promise.all([
      fonte.ordens([...ids]),
      fonte.quantidades([...ids]),
    ]);
    const ultimos = ultimoLotePorOrdem(lotes);
    const selecionadas = selecionarOrdens(ids, ordens, input.ordem);
    return Promise.all(
      selecionadas.map((ordem) =>
        montarEntrada(
          fonte,
          input.etapa,
          ordem,
          quantidades.get(ordem.id) ?? quantidadeVazia(),
          ultimos.get(ordem.id) ?? null,
        ),
      ),
    );
  }
}

export const ordemAnteriorLancamentoConsulta = new OrdemAnteriorLancamentoConsulta();
