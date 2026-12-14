import { useCallback } from 'react';
import type { EtapaContinuidadeResult } from '@/domain/producao-etapa/etapa-continuidade-policy';
import type { OrdemAnteriorCartao } from '@/domain/producao-etapa/ordem-anterior-lancamento';
import { TURNO_INFORME_MESSAGE } from '@/domain/producao-turno/producao-turno-numero';
import type { ProducaoTurnoNumero } from '@/domain/producao-turno/producao-turno-types';
import {
  consumirPedido,
  loteCriadoDaLeitura,
  pedidoDestinoConfirmado,
  pedidoSomenteVerificar,
  OrdemAnteriorLoteNovoCoordenador,
  type DialogoContinuidadeCartao,
  type FaseOrdemAnterior,
  type IntentSalvarLote,
  type LeituraOrdemAnterior,
  type LoteCriado,
  type PedidoEnvio,
  type QuantidadesLote,
} from './ordem-anterior-lote-novo-coordenador';

type ModoLote = 'forno' | 'embalagem' | 'fermentacao';
type ModoQuantidade = 'assadeiras' | 'unidades';
type ResultadoEnvio = 'parado' | 'perguntou' | 'seguir' | 'gravado' | 'falha';

export type EstadoEscolha = {
  cartoes: OrdemAnteriorCartao[] | null;
  marcadoId: string | null;
  fase: FaseOrdemAnterior | null;
  intent: IntentSalvarLote | null;
};

export type OrdemAnteriorLoteNovoParams = {
  ativo: boolean;
  isOpen: boolean;
  isSubmitting: boolean;
  mode: ModoLote;
  modoQuantidade: ModoQuantidade;
  continuidade: EtapaContinuidadeResult;
  ordemAbertaId: string | null;
  quantidades: QuantidadesLote;
  loteTurno: ProducaoTurnoNumero | null;
  totalQtyVisivel: () => number;
  montarCorpo: (continuaProduzindo: boolean) => Record<string, unknown>;
  setIsSubmitting: (value: boolean) => void;
  setMessage: (message: { type: 'success' | 'error'; text: string } | null) => void;
  onGravado: (lote: LoteCriado) => Promise<void>;
  onFalhaGravacao: (error: unknown) => void;
  onSolicitarGravacao: (continuaProduzindo: boolean) => Promise<'aviso' | 'seguiu'>;
};

export type EfeitosLeitura = {
  setEscolha: (valor: EstadoEscolha | ((prev: EstadoEscolha) => EstadoEscolha)) => void;
  setDialogo: (valor: DialogoContinuidadeCartao) => void;
  setVisivel: (visivel: boolean) => void;
  coordenador: OrdemAnteriorLoteNovoCoordenador;
  params: () => OrdemAnteriorLoteNovoParams;
  limpar: () => void;
};

export type RefsClique = {
  ocupado: boolean;
  avisoFoto: boolean;
  enviando: boolean;
};

const MENSAGEM_QUANTIDADE =
  'Informe ao menos uma quantidade maior que zero (cx, pct, un ou kg).';

export function useEnviarOrdem(
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  pedidoRef: { current: PedidoEnvio | null },
  efeitosRef: { current: EfeitosLeitura | null },
  refs: RefsClique,
) {
  return useCallback(
    (continuaProduzindo: boolean) =>
      dispararEnvio(continuaProduzindo, coordenador, paramsRef, pedidoRef, efeitosRef, refs),
    [coordenador, paramsRef, pedidoRef, efeitosRef, refs],
  );
}

export function useGravarNoDestino(
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  pedidoRef: { current: PedidoEnvio | null },
  setVisivel: (visivel: boolean) => void,
  refs: RefsClique,
) {
  return useCallback(
    (ordemDestinoId: string, continuaProduzindo: boolean) =>
      gravarNoDestino(ordemDestinoId, continuaProduzindo, paramsRef, pedidoRef, setVisivel, refs),
    [paramsRef, pedidoRef, setVisivel, refs],
  );
}

export function useAoClicarOrdem(
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  refs: RefsClique,
  setEscolha: EfeitosLeitura['setEscolha'],
  pedidoRef: { current: PedidoEnvio | null },
  enviar: (continuaProduzindo: boolean) => Promise<ResultadoEnvio>,
) {
  return useCallback(
    (intent: IntentSalvarLote, abrir: () => Promise<void>) =>
      aoClicar(intent, abrir, coordenador, paramsRef, refs, setEscolha, pedidoRef, enviar),
    [coordenador, paramsRef, refs, setEscolha, pedidoRef, enviar],
  );
}

export function useLancarEscolha(
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  refs: RefsClique,
  escolhaRef: { current: EstadoEscolha },
  setDialogo: (valor: DialogoContinuidadeCartao) => void,
  gravar: (ordemDestinoId: string, continuaProduzindo: boolean) => Promise<void>,
) {
  return useCallback(
    () => lancarEscolha(coordenador, paramsRef, refs, escolhaRef, setDialogo, gravar),
    [coordenador, paramsRef, refs, escolhaRef, setDialogo, gravar],
  );
}

export function useConfirmarCartao(
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  refs: RefsClique,
  dialogoRef: { current: DialogoContinuidadeCartao },
  setDialogo: (valor: DialogoContinuidadeCartao) => void,
  gravar: (ordemDestinoId: string, continuaProduzindo: boolean) => Promise<void>,
) {
  return useCallback(
    () => confirmarDialogoCartao(paramsRef, refs, dialogoRef, setDialogo, gravar),
    [paramsRef, refs, dialogoRef, setDialogo, gravar],
  );
}

export function estadoInicial(): EstadoEscolha {
  return { cartoes: null, marcadoId: null, fase: null, intent: null };
}

export function dialogoFechado(): DialogoContinuidadeCartao {
  return {
    open: false,
    titulo: '',
    mensagem: '',
    textoConfirmar: '',
    resumo: null,
    continuaProduzindo: true,
    ordemDestinoId: '',
  };
}

async function dispararEnvio(
  continuaProduzindo: boolean,
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  pedidoRef: { current: PedidoEnvio | null },
  efeitosRef: { current: EfeitosLeitura | null },
  refs: RefsClique,
): Promise<ResultadoEnvio> {
  if (refs.enviando) return 'parado';
  refs.enviando = true;
  refs.avisoFoto = false;
  try {
    return await enviarSePermitido(continuaProduzindo, coordenador, paramsRef, pedidoRef, efeitosRef);
  } finally {
    refs.enviando = false;
  }
}

async function enviarSePermitido(
  continuaProduzindo: boolean,
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  pedidoRef: { current: PedidoEnvio | null },
  efeitosRef: { current: EfeitosLeitura | null },
): Promise<ResultadoEnvio> {
  const pedido = consumirPedido(pedidoRef);
  const input = paramsRef.current;
  const efeitos = efeitosRef.current;
  const aviso = avisoDeEnvio(input);
  if (aviso === 'silencio' || !efeitos) return 'parado';
  if (aviso) {
    input.setMessage({ type: 'error', text: aviso });
    efeitos.setVisivel(true);
    return 'parado';
  }
  return enviarPedido(input, pedido, continuaProduzindo, coordenador, efeitos);
}

async function gravarNoDestino(
  ordemDestinoId: string,
  continuaProduzindo: boolean,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  pedidoRef: { current: PedidoEnvio | null },
  setVisivel: (visivel: boolean) => void,
  refs: RefsClique,
): Promise<void> {
  pedidoRef.current = pedidoDestinoConfirmado(ordemDestinoId);
  const resultado = await paramsRef.current.onSolicitarGravacao(continuaProduzindo);
  if (resultado !== 'aviso') return;
  refs.avisoFoto = true;
  setVisivel(false);
}

async function aoClicar(
  intent: IntentSalvarLote,
  abrir: () => Promise<void>,
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  refs: RefsClique,
  setEscolha: EfeitosLeitura['setEscolha'],
  pedidoRef: { current: PedidoEnvio | null },
  enviar: (continuaProduzindo: boolean) => Promise<ResultadoEnvio>,
): Promise<void> {
  const input = paramsRef.current;
  if (!input.ativo) {
    await abrir();
    return;
  }
  if (cliqueBloqueado(refs, input.isSubmitting)) return;
  refs.ocupado = true;
  try {
    await verificarAntesDoDialogo(intent, abrir, input, coordenador, setEscolha, pedidoRef, enviar);
  } finally {
    refs.ocupado = false;
  }
}

async function verificarAntesDoDialogo(
  intent: IntentSalvarLote,
  abrir: () => Promise<void>,
  input: OrdemAnteriorLoteNovoParams,
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  setEscolha: EfeitosLeitura['setEscolha'],
  pedidoRef: { current: PedidoEnvio | null },
  enviar: (continuaProduzindo: boolean) => Promise<ResultadoEnvio>,
): Promise<void> {
  setEscolha((prev) => ({ ...prev, intent }));
  if (!coordenador.precisaVerificar(intent, input.continuidade)) {
    await abrir();
    return;
  }
  pedidoRef.current = pedidoSomenteVerificar();
  const resultado = await enviar(intent === 'salvar');
  if (resultado === 'seguir') await abrir();
}

async function lancarEscolha(
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  refs: RefsClique,
  escolhaRef: { current: EstadoEscolha },
  setDialogo: (valor: DialogoContinuidadeCartao) => void,
  gravar: (ordemDestinoId: string, continuaProduzindo: boolean) => Promise<void>,
): Promise<void> {
  if (cliqueBloqueado(refs, paramsRef.current.isSubmitting)) return;
  const decisao = decisaoDoLancamento(escolhaRef.current, paramsRef.current, coordenador);
  if (!decisao) return;
  if (decisao.tipo === 'dialogo') {
    paramsRef.current.setMessage(null);
    setDialogo(decisao.dialogo);
    return;
  }
  refs.ocupado = true;
  try {
    await gravar(decisao.ordemDestinoId, decisao.continuaProduzindo);
  } finally {
    refs.ocupado = false;
  }
}

async function confirmarDialogoCartao(
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  refs: RefsClique,
  dialogoRef: { current: DialogoContinuidadeCartao },
  setDialogo: (valor: DialogoContinuidadeCartao) => void,
  gravar: (ordemDestinoId: string, continuaProduzindo: boolean) => Promise<void>,
): Promise<void> {
  const atual = dialogoRef.current;
  if (!atual.open || cliqueBloqueado(refs, paramsRef.current.isSubmitting)) return;
  refs.ocupado = true;
  setDialogo(dialogoFechado());
  try {
    await gravar(atual.ordemDestinoId, atual.continuaProduzindo);
  } finally {
    refs.ocupado = false;
  }
}

function decisaoDoLancamento(
  escolha: EstadoEscolha,
  input: OrdemAnteriorLoteNovoParams,
  coordenador: OrdemAnteriorLoteNovoCoordenador,
) {
  const cartao = escolha.cartoes?.find((item) => item.ordemProducaoId === escolha.marcadoId);
  if (!cartao || !escolha.intent) return null;
  const quantidadeNova = coordenador.quantidadeNova(cartao.unidade, input.quantidades);
  const decisao = coordenador.aposMarca({ cartao, quantidadeNova, intent: escolha.intent });
  if (decisao.tipo === 'gravar') return { ...decisao, ordemDestinoId: cartao.ordemProducaoId };
  return decisao;
}

async function enviarPedido(
  input: OrdemAnteriorLoteNovoParams,
  pedido: PedidoEnvio,
  continuaProduzindo: boolean,
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  efeitos: EfeitosLeitura,
): Promise<ResultadoEnvio> {
  if (!modoComEscolha(input.mode) || !input.ordemAbertaId) return 'parado';
  input.setIsSubmitting(true);
  input.setMessage(null);
  efeitos.setEscolha((prev) => ({ ...prev, fase: pedido.fase }));
  try {
    const leitura = await coordenador.postar({
      mode: input.mode,
      ordemAbertaId: input.ordemAbertaId,
      pedido,
      corpo: input.montarCorpo(continuaProduzindo),
    });
    return await aplicarLeitura(leitura, efeitos);
  } finally {
    input.setIsSubmitting(false);
  }
}

function aplicarLeitura(leitura: LeituraOrdemAnterior, efeitos: EfeitosLeitura): Promise<ResultadoEnvio> {
  if (leitura.http.tipo === 'perguntar') return Promise.resolve(aplicarPergunta(leitura.http.cartoes, efeitos));
  if (leitura.http.tipo === 'falha') return Promise.resolve(aplicarFalha(leitura.http.mensagem, efeitos));
  if (leitura.http.tipo === 'seguir') return Promise.resolve('seguir');
  return aplicarGravado(leitura.cru, efeitos);
}

function aplicarPergunta(cartoes: OrdemAnteriorCartao[], efeitos: EfeitosLeitura): ResultadoEnvio {
  efeitos.setDialogo(dialogoFechado());
  efeitos.setEscolha((prev) => ({
    ...prev,
    cartoes,
    marcadoId: efeitos.coordenador.idMarcado(cartoes),
  }));
  efeitos.setVisivel(true);
  return 'perguntou';
}

function aplicarFalha(mensagem: string, efeitos: EfeitosLeitura): ResultadoEnvio {
  efeitos.params().setMessage({ type: 'error', text: mensagem });
  efeitos.setVisivel(true);
  return 'falha';
}

async function aplicarGravado(
  cru: Record<string, unknown> | null,
  efeitos: EfeitosLeitura,
): Promise<ResultadoEnvio> {
  efeitos.limpar();
  try {
    await efeitos.params().onGravado(loteCriadoDaLeitura(cru));
  } catch (error) {
    efeitos.params().onFalhaGravacao(error);
  }
  return 'gravado';
}

function avisoDeEnvio(input: OrdemAnteriorLoteNovoParams): string | null | 'silencio' {
  if (!modoComEscolha(input.mode) || !input.ordemAbertaId) return 'silencio';
  if (input.totalQtyVisivel() <= 0) return MENSAGEM_QUANTIDADE;
  if (input.loteTurno == null) return TURNO_INFORME_MESSAGE;
  return null;
}

function modoComEscolha(mode: ModoLote): mode is 'forno' | 'embalagem' {
  return mode === 'forno' || mode === 'embalagem';
}

function cliqueBloqueado(refs: RefsClique, isSubmitting: boolean): boolean {
  return refs.ocupado || refs.avisoFoto || refs.enviando || isSubmitting;
}
