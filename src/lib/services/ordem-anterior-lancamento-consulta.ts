import { FonteProducao } from './ordem-anterior-fonte-producao';
import {
  derivarUnidadePrincipal,
  resolverExibicaoCardEmbalagem,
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
  type EtapaQuantidade,
} from '@/domain/producao-etapa/etapa-quantidade';
import type { Quantidade } from '@/domain/types/inventario';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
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

const APRESENTACAO_FILTRO: ApresentacaoOrdemAnterior = {
  produto: '',
  temMultiplasAssadeirasCadastradas: false,
  assadeiraCtx: null,
};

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
  const produzido = qtd.embalagem;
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

function montarEntrada(
  etapa: EtapaConsulta,
  ordem: OrdemProducaoRecord,
  qtd: QuantidadesOrdemAnterior,
  ultimoLoteAnteriorEm: string | null,
  apresentacao: ApresentacaoOrdemAnterior,
): OrdemAnteriorEntrada {
  const medidas =
    etapa === 'forno'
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

type MontagemEntradas = {
  etapa: EtapaConsulta;
  selecionadas: OrdemProducaoRecord[];
  quantidades: Map<string, QuantidadesOrdemAnterior>;
  ultimos: Map<string, string>;
  apresentacao: Map<string, ApresentacaoOrdemAnterior>;
};

function montarEntradas(input: MontagemEntradas): OrdemAnteriorEntrada[] {
  return input.selecionadas.map((ordem) =>
    montarEntrada(
      input.etapa,
      ordem,
      input.quantidades.get(ordem.id) ?? quantidadeVazia(),
      input.ultimos.get(ordem.id) ?? null,
      input.apresentacao.get(ordem.id) ?? APRESENTACAO_FILTRO,
    ),
  );
}

async function mapaApresentacao(
  fonte: OrdemAnteriorFonte,
  ordens: OrdemProducaoRecord[],
): Promise<Map<string, ApresentacaoOrdemAnterior>> {
  const pares = await Promise.all(
    ordens.map(async (ordem) => [ordem.id, await fonte.apresentacao(ordem)] as const),
  );
  return new Map(pares);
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
    const [ordens, quantidades] = await Promise.all([
      fonte.ordens([...ids]),
      fonte.quantidades([...ids]),
    ]);
    const selecionadas = selecionarOrdens(ids, ordens, input.ordem);
    const ultimos = ultimoLotePorOrdem(lotes);
    const apresentacaoFiltro =
      input.etapa === 'embalagem' ? await mapaApresentacao(fonte, selecionadas) : new Map();
    const filtro = montarEntradas({
      etapa: input.etapa,
      selecionadas,
      quantidades,
      ultimos,
      apresentacao: apresentacaoFiltro,
    });
    const lancamento = new OrdemAnteriorLancamento();
    const contexto = {
      etapa: input.etapa,
      agora: input.agora,
      aberta: exigirAberta(filtro, input.ordem.id),
      candidatas: filtro,
    };
    const antigas = lancamento.candidatas(contexto);
    if (antigas.length === 0) return resultadoDaAcao([], input);
    const apresentacaoCartoes = await this.apresentacaoCartoes(
      fonte,
      input.etapa,
      selecionadas,
      antigas,
      input.ordem.id,
      apresentacaoFiltro,
    );
    const entradasCartao = montarEntradas({
      etapa: input.etapa,
      selecionadas,
      quantidades,
      ultimos,
      apresentacao: apresentacaoCartoes,
    });
    const cartoes = lancamento.avaliar({
      etapa: input.etapa,
      agora: input.agora,
      aberta: exigirAberta(entradasCartao, input.ordem.id),
      candidatas: entradasCartao,
    });
    return resultadoDaAcao(cartoes, input);
  }

  private async apresentacaoCartoes(
    fonte: OrdemAnteriorFonte,
    etapa: EtapaConsulta,
    selecionadas: OrdemProducaoRecord[],
    antigas: OrdemAnteriorEntrada[],
    ordemAbertaId: string,
    jaCarregada: Map<string, ApresentacaoOrdemAnterior>,
  ): Promise<Map<string, ApresentacaoOrdemAnterior>> {
    if (etapa === 'embalagem') return jaCarregada;
    const ids = new Set([...antigas.map((entrada) => entrada.ordemProducaoId), ordemAbertaId]);
    const ordens = selecionadas.filter((ordem) => ids.has(ordem.id));
    return mapaApresentacao(fonte, ordens);
  }
}

export const ordemAnteriorLancamentoConsulta = new OrdemAnteriorLancamentoConsulta();
