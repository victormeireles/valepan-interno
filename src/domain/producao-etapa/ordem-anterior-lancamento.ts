import { converterLtParaCaixasEmbalagem } from '@/domain/producao-etapa/etapa-cascata-display';
import type { AssadeiraMetaContext } from '@/domain/producao-etapa/etapa-meta-referencia-resolver';
import type { EtapaQuantidade, ModoQuantidadeEtapa } from '@/domain/producao-etapa/etapa-quantidade';
import { shouldShowAssadeiraNomeTag } from '@/domain/producao-etapa/should-show-assadeira-nome-tag';

const JANELA_LOTE_MS = 6 * 60 * 60 * 1000;

export type OrdemAnteriorFaixa = 'ja-boleado' | 'ja-assado' | 'voce-abriu';

export type OrdemAnteriorUnidade = 'lt' | 'un' | 'cx' | 'pct' | 'kg';

export type OrdemAnteriorEntrada = {
  ordemProducaoId: string;
  dataProducao: string;
  ordemPlanejamento: number;
  produtoId: string;
  assadeiraId: string | null;
  tipoEstoqueId: string;
  produto: string;
  produzido: number;
  meta: number;
  unidade: OrdemAnteriorUnidade;
  realizadoAnterior: number;
  realizadoAtual: number;
  ultimoLoteAnteriorEm: string | null;
  finalizada: boolean;
  assadeiraNome?: string | null;
  temMultiplasAssadeirasCadastradas?: boolean;
  assadeiraCorHex?: string | null;
};

export type OrdemAnteriorCartao = {
  ordemProducaoId: string;
  dataProducao: string;
  produto: string;
  produzido: number;
  meta: number;
  unidade: OrdemAnteriorUnidade;
  faixa: OrdemAnteriorFaixa | null;
  vaiReabrir: boolean;
  marcada: boolean;
  assadeira?: string;
  assadeiraCorHex?: string;
};

type AvaliarOrdemAnterior = {
  etapa: 'forno' | 'embalagem';
  agora: Date;
  aberta: OrdemAnteriorEntrada;
  candidatas: OrdemAnteriorEntrada[];
};

type EmbalagemRealizadoInput = {
  assadeiraCtx: AssadeiraMetaContext | null;
  fornoAssadeiras: number;
  fornoUnidades: number;
  caixasEmbaladas: number;
  unidadesEmbaladas: number;
};

type RotuloQuantidadeLote = {
  caixas: number;
  pacotes: number;
  unidades: number;
  kg: number;
  unidadeForno?: 'lt' | 'un';
};

export class OrdemAnteriorLancamento {
  candidatas(input: AvaliarOrdemAnterior): OrdemAnteriorEntrada[] {
    return filtrarAntigas(input);
  }

  avaliar(input: AvaliarOrdemAnterior): OrdemAnteriorCartao[] {
    const antigas = this.candidatas(input);
    if (antigas.length === 0) return [];
    return montarCartoes(input.etapa, antigas, input.aberta);
  }
}

export class OrdemAnteriorAcao {
  decidir(input: {
    cartoes: OrdemAnteriorCartao[];
    destinoConfirmado: boolean;
    somenteVerificar: boolean;
  }): 'perguntar' | 'seguir' | 'gravar' {
    if (input.destinoConfirmado) return 'gravar';
    if (input.cartoes.length > 0) return 'perguntar';
    if (input.somenteVerificar) return 'seguir';
    return 'gravar';
  }

  seConsultaFalhar(somenteVerificar: boolean): 'seguir' | 'gravar' {
    return somenteVerificar ? 'seguir' : 'gravar';
  }
}

export class OrdemAnteriorRealizado {
  forno(
    modo: ModoQuantidadeEtapa,
    fermentacao: EtapaQuantidade,
    forno: EtapaQuantidade,
  ): { anterior: number; atual: number } {
    if (modo === 'assadeiras') {
      return { anterior: fermentacao.assadeiras, atual: forno.assadeiras };
    }
    return { anterior: fermentacao.unidades, atual: forno.unidades };
  }

  embalagem(input: EmbalagemRealizadoInput): { anterior: number; atual: number } {
    if (!input.assadeiraCtx) {
      return { anterior: input.fornoUnidades, atual: input.unidadesEmbaladas };
    }
    return {
      anterior: converterLtParaCaixasEmbalagem(input.fornoAssadeiras, input.assadeiraCtx),
      atual: input.caixasEmbaladas,
    };
  }
}

export function tituloDiaOrdem(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}

export function rotuloQuantidadeLote(partes: RotuloQuantidadeLote): string {
  if (partes.unidadeForno) return `${partes.caixas} ${partes.unidadeForno}`;
  return trechosQuantidade(partes).join(' · ');
}

function filtrarAntigas(input: AvaliarOrdemAnterior): OrdemAnteriorEntrada[] {
  return input.candidatas
    .filter((candidata) => candidataCabe(input.aberta, candidata, input.agora))
    .sort(compararOrdemAnterior);
}

function candidataCabe(
  aberta: OrdemAnteriorEntrada,
  candidata: OrdemAnteriorEntrada,
  agora: Date,
): boolean {
  return (
    candidata.ordemProducaoId !== aberta.ordemProducaoId &&
    mesmoPao(aberta, candidata) &&
    ordemMaisAntiga(aberta, candidata) &&
    loteNaJanela(candidata.ultimoLoteAnteriorEm, agora) &&
    candidata.realizadoAtual < candidata.realizadoAnterior
  );
}

function mesmoPao(aberta: OrdemAnteriorEntrada, candidata: OrdemAnteriorEntrada): boolean {
  return (
    candidata.produtoId === aberta.produtoId &&
    candidata.assadeiraId === aberta.assadeiraId &&
    candidata.tipoEstoqueId === aberta.tipoEstoqueId
  );
}

function ordemMaisAntiga(aberta: OrdemAnteriorEntrada, candidata: OrdemAnteriorEntrada): boolean {
  if (candidata.dataProducao < aberta.dataProducao) return true;
  if (candidata.dataProducao > aberta.dataProducao) return false;
  return candidata.ordemPlanejamento < aberta.ordemPlanejamento;
}

function loteNaJanela(iso: string | null, agora: Date): boolean {
  if (!iso) return false;
  const instante = Date.parse(iso);
  if (Number.isNaN(instante)) return false;
  const idade = agora.getTime() - instante;
  return idade >= 0 && idade < JANELA_LOTE_MS;
}

function compararOrdemAnterior(esquerda: OrdemAnteriorEntrada, direita: OrdemAnteriorEntrada): number {
  if (esquerda.dataProducao !== direita.dataProducao) {
    return esquerda.dataProducao < direita.dataProducao ? -1 : 1;
  }
  return esquerda.ordemPlanejamento - direita.ordemPlanejamento;
}

function montarCartoes(
  etapa: AvaliarOrdemAnterior['etapa'],
  antigas: OrdemAnteriorEntrada[],
  aberta: OrdemAnteriorEntrada,
): OrdemAnteriorCartao[] {
  const faixaPrimeira: OrdemAnteriorFaixa = etapa === 'forno' ? 'ja-boleado' : 'ja-assado';
  const cartoes = antigas.map((entrada, indice) =>
    montarCartao(entrada, indice === 0, indice === 0 ? faixaPrimeira : null),
  );
  cartoes.push(montarCartao(aberta, false, 'voce-abriu'));
  return cartoes;
}

function montarCartao(
  entrada: OrdemAnteriorEntrada,
  marcada: boolean,
  faixa: OrdemAnteriorFaixa | null,
): OrdemAnteriorCartao {
  const cartao: OrdemAnteriorCartao = {
    ordemProducaoId: entrada.ordemProducaoId,
    dataProducao: entrada.dataProducao,
    produto: entrada.produto,
    produzido: entrada.produzido,
    meta: entrada.meta,
    unidade: entrada.unidade,
    faixa,
    vaiReabrir: entrada.finalizada,
    marcada,
  };
  aplicarAssadeira(cartao, entrada);
  return cartao;
}

function aplicarAssadeira(cartao: OrdemAnteriorCartao, entrada: OrdemAnteriorEntrada): void {
  const visivel = shouldShowAssadeiraNomeTag({
    assadeiraNome: entrada.assadeiraNome,
    temMultiplasAssadeirasCadastradas: entrada.temMultiplasAssadeirasCadastradas,
  });
  const nome = entrada.assadeiraNome?.trim();
  if (!visivel || !nome) return;
  cartao.assadeira = nome;
  const cor = entrada.assadeiraCorHex?.trim();
  if (cor) cartao.assadeiraCorHex = cor;
}

function trechosQuantidade(partes: RotuloQuantidadeLote): string[] {
  const trechos: string[] = [];
  if (partes.caixas > 0) trechos.push(`${partes.caixas} cx`);
  if (partes.pacotes > 0) trechos.push(`${partes.pacotes} pct`);
  if (partes.unidades > 0) trechos.push(`${partes.unidades} un`);
  if (partes.kg > 0) trechos.push(`${partes.kg} kg`);
  return trechos;
}
