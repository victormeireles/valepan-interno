import { useCallback, useEffect, useRef, useState } from 'react';
import type { DialogoContinuidadeCartao, PedidoEnvio } from './ordem-anterior-lote-novo-coordenador';
import { OrdemAnteriorLoteNovoCoordenador } from './ordem-anterior-lote-novo-coordenador';
import {
  dialogoFechado,
  estadoInicial,
  useAoClicarOrdem,
  useConfirmarCartao,
  useEnviarOrdem,
  useGravarNoDestino,
  useLancarEscolha,
  type EfeitosLeitura,
  type EstadoEscolha,
  type OrdemAnteriorLoteNovoParams,
  type RefsClique,
} from './ordem-anterior-lote-novo-acoes';

export type { OrdemAnteriorLoteNovoParams };

type EstadoTela = ReturnType<typeof useEscolhaState>;

export function useOrdemAnteriorLoteNovo(params: OrdemAnteriorLoteNovoParams) {
  const coordenador = useRef(new OrdemAnteriorLoteNovoCoordenador()).current;
  const paramsRef = useRef(params);
  const efeitosRef = useRef<EfeitosLeitura | null>(null);
  const refs = useRef<RefsClique>({ ocupado: false, avisoFoto: false, enviando: false }).current;
  const estado = useEscolhaState(params.isOpen);
  paramsRef.current = params;
  efeitosRef.current = efeitosDaEscolha(estado, coordenador, paramsRef);
  const acoes = useAcoesOrdem(coordenador, paramsRef, efeitosRef, refs, estado);
  useLimparTravas(params.isOpen, refs);
  return montarApi(params, paramsRef, coordenador, estado, refs, acoes);
}

function useAcoesOrdem(
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  efeitosRef: { current: EfeitosLeitura | null },
  refs: RefsClique,
  estado: EstadoTela,
) {
  const enviar = useEnviarOrdem(coordenador, paramsRef, estado.pedidoRef, efeitosRef, refs);
  const gravarNoDestino = useGravarNoDestino(paramsRef, estado.pedidoRef, estado.setVisivel, refs);
  const aoClicar = useAoClicarOrdem(coordenador, paramsRef, refs, estado.setEscolha, estado.pedidoRef, enviar);
  const onLancar = useLancarEscolha(coordenador, paramsRef, refs, estado.escolhaRef, estado.setDialogo, gravarNoDestino);
  const onConfirmarDialogo = useConfirmarCartao(paramsRef, refs, estado.dialogoRef, estado.setDialogo, gravarNoDestino);
  return { enviar, aoClicar, onLancar, onConfirmarDialogo };
}

function useLimparTravas(isOpen: boolean, refs: RefsClique) {
  useEffect(() => {
    if (isOpen) return;
    refs.avisoFoto = false;
    refs.ocupado = false;
  }, [isOpen, refs]);
}

function useEscolhaState(isOpen: boolean) {
  const [escolha, setEscolha] = useState<EstadoEscolha>(estadoInicial);
  const [dialogo, setDialogo] = useState<DialogoContinuidadeCartao>(dialogoFechado);
  const [visivel, setVisivel] = useState(false);
  const escolhaRef = useRef(escolha);
  const dialogoRef = useRef(dialogo);
  const pedidoRef = useRef<PedidoEnvio | null>(null);
  escolhaRef.current = escolha;
  dialogoRef.current = dialogo;
  const limpar = useLimparEscolha(pedidoRef, setEscolha, setDialogo, setVisivel);
  useEffect(() => {
    if (isOpen) return;
    limpar();
  }, [isOpen, limpar]);
  return {
    escolha,
    setEscolha,
    dialogo,
    setDialogo,
    visivel,
    setVisivel,
    escolhaRef,
    dialogoRef,
    pedidoRef,
    limpar,
  };
}

function useLimparEscolha(
  pedidoRef: { current: PedidoEnvio | null },
  setEscolha: (valor: EstadoEscolha) => void,
  setDialogo: (valor: DialogoContinuidadeCartao) => void,
  setVisivel: (visivel: boolean) => void,
) {
  return useCallback(() => {
    pedidoRef.current = null;
    setEscolha(estadoInicial());
    setDialogo(dialogoFechado());
    setVisivel(false);
  }, [pedidoRef, setEscolha, setDialogo, setVisivel]);
}

function efeitosDaEscolha(
  estado: EstadoTela,
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
): EfeitosLeitura {
  return {
    setEscolha: estado.setEscolha,
    setDialogo: estado.setDialogo,
    setVisivel: estado.setVisivel,
    coordenador,
    params: () => paramsRef.current,
    limpar: estado.limpar,
  };
}

function montarApi(
  params: OrdemAnteriorLoteNovoParams,
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  coordenador: OrdemAnteriorLoteNovoCoordenador,
  estado: EstadoTela,
  refs: RefsClique,
  acoes: ReturnType<typeof useAcoesOrdem>,
) {
  return {
    cartoes: cartoesVisiveis(estado),
    marcadoId: estado.escolha.marcadoId,
    rotuloLote: rotuloAtual(params, coordenador),
    dialogo: estado.dialogo,
    enviar: acoes.enviar,
    aoClicar: acoes.aoClicar,
    onLancar: acoes.onLancar,
    onConfirmarDialogo: acoes.onConfirmarDialogo,
    onMarcar: (id: string) => estado.setEscolha((prev) => ({ ...prev, marcadoId: id })),
    onVoltar: () => voltarEscolha(paramsRef, refs, estado.limpar),
    onVoltarDialogo: () => voltarEscolha(paramsRef, refs, estado.limpar),
    cancelarPedido: () => cancelarEscolha(refs, estado.limpar),
  };
}

function cartoesVisiveis(estado: EstadoTela): EstadoEscolha['cartoes'] {
  if (!estado.visivel || !estado.escolha.cartoes || estado.escolha.cartoes.length === 0) return null;
  return estado.escolha.cartoes;
}

function rotuloAtual(params: OrdemAnteriorLoteNovoParams, coordenador: OrdemAnteriorLoteNovoCoordenador): string {
  if (params.mode !== 'forno' && params.mode !== 'embalagem') return '';
  return coordenador.rotulo(params.mode, params.modoQuantidade, params.quantidades);
}

function voltarEscolha(
  paramsRef: { current: OrdemAnteriorLoteNovoParams },
  refs: RefsClique,
  limpar: () => void,
) {
  if (paramsRef.current.isSubmitting || refs.enviando) return;
  cancelarEscolha(refs, limpar);
}

function cancelarEscolha(refs: RefsClique, limpar: () => void) {
  refs.avisoFoto = false;
  limpar();
}
