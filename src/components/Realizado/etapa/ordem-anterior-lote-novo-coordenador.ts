import { EtapaContinuidadeCopy } from '@/domain/producao-etapa/etapa-continuidade-copy';
import {
  resolveEtapaContinuidade,
  type EtapaContinuidadeResult,
} from '@/domain/producao-etapa/etapa-continuidade-policy';
import {
  OrdemAnteriorEscolhaFluxo,
  type OrdemAnteriorRespostaHttp,
} from '@/domain/producao-etapa/ordem-anterior-escolha-fluxo';
import {
  rotuloQuantidadeLote,
  type OrdemAnteriorCartao,
  type OrdemAnteriorUnidade,
} from '@/domain/producao-etapa/ordem-anterior-lancamento';
import type { EtapaContinuidadeQuantidadeResumoProps } from './EtapaContinuidadeQuantidadeResumo';

export type IntentSalvarLote = 'salvar' | 'salvar-finalizar';
export type FaseOrdemAnterior = 'verificar' | 'lancar';
type ModoQuantidade = 'assadeiras' | 'unidades';
type BuscarRede = (url: string, init: RequestInit) => Promise<Response>;

export type QuantidadesLote = {
  caixas: number;
  pacotes: number;
  unidades: number;
  kg: number;
};

export type PedidoEnvio = {
  fase: FaseOrdemAnterior;
  somenteVerificar: boolean;
  destinoConfirmado: boolean;
  ordemDestinoId: string | null;
};

export type LoteCriado = {
  loteId?: string;
  insumoConsumo?: { avisos?: string[] };
};

export type LeituraOrdemAnterior = {
  http: OrdemAnteriorRespostaHttp;
  cru: Record<string, unknown> | null;
};

export type DialogoContinuidadeCartao = {
  open: boolean;
  titulo: string;
  mensagem: string;
  textoConfirmar: string;
  resumo: EtapaContinuidadeQuantidadeResumoProps | null;
  continuaProduzindo: boolean;
  ordemDestinoId: string;
};

type EntradaPost = {
  mode: 'forno' | 'embalagem';
  ordemAbertaId: string;
  pedido: PedidoEnvio;
  corpo: Record<string, unknown>;
};

export class OrdemAnteriorLoteNovoCoordenador {
  private readonly fluxo = new OrdemAnteriorEscolhaFluxo();

  constructor(private readonly buscarRede: BuscarRede = fetch) {}

  precisaVerificar(intent: IntentSalvarLote, continuidade: EtapaContinuidadeResult): boolean {
    return this.fluxo.precisaSoVerificar({ intent, continuidade });
  }

  quantidadeNova(unidade: OrdemAnteriorUnidade, quantidades: QuantidadesLote): number {
    if (unidade === 'lt' || unidade === 'cx') return quantidades.caixas;
    if (unidade === 'pct') return quantidades.pacotes;
    if (unidade === 'kg') return quantidades.kg;
    return quantidades.unidades;
  }

  rotulo(mode: 'forno' | 'embalagem', modo: ModoQuantidade, quantidades: QuantidadesLote): string {
    if (mode === 'forno') return rotuloForno(modo, quantidades);
    return rotuloQuantidadeLote(quantidades);
  }

  idMarcado(cartoes: OrdemAnteriorCartao[]): string | null {
    return cartoes.find((cartao) => cartao.marcada)?.ordemProducaoId ?? null;
  }

  aposMarca(input: {
    cartao: OrdemAnteriorCartao;
    quantidadeNova: number;
    intent: IntentSalvarLote;
  }):
    | { tipo: 'gravar'; continuaProduzindo: boolean }
    | { tipo: 'dialogo'; dialogo: DialogoContinuidadeCartao } {
    const decisao = this.fluxo.depoisDaMarca(input);
    if (!decisao.mostrarContinuidade) {
      return { tipo: 'gravar', continuaProduzindo: decisao.continuaProduzindo };
    }
    return { tipo: 'dialogo', dialogo: dialogoDoCartao(input, decisao.continuaProduzindo) };
  }

  async postar(input: EntradaPost): Promise<LeituraOrdemAnterior> {
    try {
      const resposta = await this.buscarRede.call(globalThis, urlDoLote(input), opcoesPost(input));
      return await lerRespostaHttp(this.fluxo, input.pedido.fase, resposta);
    } catch {
      return leituraRede(this.fluxo, input.pedido.fase);
    }
  }
}

export function pedidoSomenteVerificar(): PedidoEnvio {
  return {
    fase: 'verificar',
    somenteVerificar: true,
    destinoConfirmado: false,
    ordemDestinoId: null,
  };
}

export function pedidoDestinoConfirmado(ordemDestinoId: string): PedidoEnvio {
  return {
    fase: 'lancar',
    somenteVerificar: false,
    destinoConfirmado: true,
    ordemDestinoId,
  };
}

export function consumirPedido(ref: { current: PedidoEnvio | null }): PedidoEnvio {
  const pedido = ref.current ?? pedidoSemFlags();
  ref.current = null;
  return pedido;
}

export function loteCriadoDaLeitura(cru: Record<string, unknown> | null): LoteCriado {
  if (!cru || typeof cru.loteId !== 'string') return {};
  const avisos = avisosDoCorpo(cru.insumoConsumo);
  if (!avisos) return { loteId: cru.loteId };
  return { loteId: cru.loteId, insumoConsumo: { avisos } };
}

function pedidoSemFlags(): PedidoEnvio {
  return {
    fase: 'lancar',
    somenteVerificar: false,
    destinoConfirmado: false,
    ordemDestinoId: null,
  };
}

function rotuloForno(modo: ModoQuantidade, quantidades: QuantidadesLote): string {
  const emLatas = modo === 'assadeiras';
  return rotuloQuantidadeLote({
    caixas: emLatas ? quantidades.caixas : quantidades.unidades,
    pacotes: 0,
    unidades: 0,
    kg: 0,
    unidadeForno: emLatas ? 'lt' : 'un',
  });
}

function dialogoDoCartao(
  input: { cartao: OrdemAnteriorCartao; quantidadeNova: number; intent: IntentSalvarLote },
  continuaProduzindo: boolean,
): DialogoContinuidadeCartao {
  const totalProjetado = input.cartao.produzido + input.quantidadeNova;
  const continuidade = resolveEtapaContinuidade({
    totalProjetado,
    metaReferencia: input.cartao.meta,
    unidade: input.cartao.unidade,
  });
  return {
    open: true,
    ...textosContinuidade(input.intent, input.cartao, totalProjetado, continuidade),
    continuaProduzindo,
    ordemDestinoId: input.cartao.ordemProducaoId,
  };
}

function textosContinuidade(
  intent: IntentSalvarLote,
  cartao: OrdemAnteriorCartao,
  totalProjetado: number,
  continuidade: EtapaContinuidadeResult,
): Pick<DialogoContinuidadeCartao, 'titulo' | 'mensagem' | 'textoConfirmar' | 'resumo'> {
  if (intent === 'salvar-finalizar') return textosFinalizar(cartao, totalProjetado, continuidade);
  return {
    titulo: EtapaContinuidadeCopy.tituloContinuar(),
    mensagem: EtapaContinuidadeCopy.mensagemContinuar(),
    textoConfirmar: continuidade.textoConfirmacaoContinuar,
    resumo: null,
  };
}

function textosFinalizar(
  cartao: OrdemAnteriorCartao,
  totalProjetado: number,
  continuidade: EtapaContinuidadeResult,
): Pick<DialogoContinuidadeCartao, 'titulo' | 'mensagem' | 'textoConfirmar' | 'resumo'> {
  return {
    titulo: EtapaContinuidadeCopy.tituloFinalizarAbaixo(),
    mensagem: EtapaContinuidadeCopy.mensagemFinalizarAbaixo(),
    textoConfirmar: continuidade.textoConfirmacaoFinalizar,
    resumo: {
      lancado: totalProjetado,
      ordem: cartao.meta,
      naoProduzido: continuidade.quantidadeNaoProduzida,
      unidade: cartao.unidade,
    },
  };
}

function urlDoLote(input: EntradaPost): string {
  const id = input.pedido.ordemDestinoId ?? input.ordemAbertaId;
  if (input.mode === 'embalagem') return `/api/producao/embalagem/pedido/${id}/lote`;
  return `/api/producao/forno/ordem/${id}/lote`;
}

function opcoesPost(input: EntradaPost): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpoComFlag(input.corpo, input.pedido)),
  };
}

function corpoComFlag(base: Record<string, unknown>, pedido: PedidoEnvio): Record<string, unknown> {
  const corpo = { ...base };
  delete corpo.somenteVerificar;
  delete corpo.destinoConfirmado;
  if (pedido.somenteVerificar) return { ...corpo, somenteVerificar: true };
  if (pedido.destinoConfirmado) return { ...corpo, destinoConfirmado: true };
  return corpo;
}

function leituraRede(fluxo: OrdemAnteriorEscolhaFluxo, fase: FaseOrdemAnterior): LeituraOrdemAnterior {
  return {
    http: fluxo.interpretarHttp({ fase, redeCaiu: true, status: 0, body: {} }),
    cru: null,
  };
}

async function lerRespostaHttp(
  fluxo: OrdemAnteriorEscolhaFluxo,
  fase: FaseOrdemAnterior,
  resposta: Response,
): Promise<LeituraOrdemAnterior> {
  const cru = await lerRegistro(resposta);
  if (!cru) return falhaSemJson(fluxo, fase);
  return {
    http: fluxo.interpretarHttp({
      fase,
      redeCaiu: false,
      status: resposta.status,
      body: corpoInterpretavel(cru),
    }),
    cru,
  };
}

function falhaSemJson(fluxo: OrdemAnteriorEscolhaFluxo, fase: FaseOrdemAnterior): LeituraOrdemAnterior {
  return {
    http: fluxo.interpretarHttp({ fase, redeCaiu: false, status: 0, body: {} }),
    cru: null,
  };
}

function corpoInterpretavel(cru: Record<string, unknown>) {
  return {
    code: typeof cru.code === 'string' ? cru.code : undefined,
    cartoes: Array.isArray(cru.cartoes) ? (cru.cartoes as OrdemAnteriorCartao[]) : undefined,
    seguir: cru.seguir === true,
    error: cru.error,
  };
}

async function lerRegistro(resposta: Response): Promise<Record<string, unknown> | null> {
  try {
    const valor: unknown = await resposta.json();
    if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return null;
    return valor as Record<string, unknown>;
  } catch {
    return null;
  }
}

function avisosDoCorpo(insumo: unknown): string[] | null {
  if (!insumo || typeof insumo !== 'object' || Array.isArray(insumo)) return null;
  const avisos = (insumo as { avisos?: unknown }).avisos;
  if (!Array.isArray(avisos)) return null;
  return avisos.filter((item): item is string => typeof item === 'string');
}
