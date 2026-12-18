import { useEffect, useRef, useState } from 'react';
import { getReclamacaoPainel, listReclamacoes } from '@/app/actions/reclamacao-actions';
import { filtroDaLista } from '@/domain/reclamacoes/reclamacao-filtro';
import type {
  ReclamacaoPainel,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import type {
  ReclamacaoListFiltro,
  ReclamacaoListItem,
} from '@/domain/reclamacoes/reclamacao-types';

/** Busca de novo quando o filtro muda ou quando a página é atualizada no servidor. */
function useBusca<T>(
  inicial: T,
  filtro: ReclamacaoListFiltro,
  filtroInicial: ReclamacaoListFiltro,
  buscar: (filtro: ReclamacaoListFiltro) => Promise<T>,
  onErro: () => void,
) {
  const [valor, setValor] = useState(inicial);
  const [carregando, setCarregando] = useState(false);
  const avisarErro = useRef(onErro);
  useEffect(() => {
    avisarErro.current = onErro;
  });
  const chave = JSON.stringify(filtro);
  const padrao = chave === JSON.stringify(filtroInicial);

  useEffect(() => {
    if (padrao) {
      setValor(inicial);
      setCarregando(false);
      return;
    }
    let cancelado = false;
    setCarregando(true);
    buscar(JSON.parse(chave) as ReclamacaoListFiltro)
      .then((proximo) => {
        if (!cancelado) setValor(proximo);
      })
      .catch(() => {
        if (!cancelado) avisarErro.current();
      })
      .finally(() => {
        if (!cancelado) setCarregando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [chave, padrao, inicial, buscar]);

  return { valor, carregando };
}

type Entrada = {
  initialItens: ReclamacaoListItem[];
  initialPainel: ReclamacaoPainel;
  filtro: ReclamacaoListFiltro;
  filtroInicial: ReclamacaoListFiltro;
  recorte: ReclamacaoPeriodo | null;
  onErro: () => void;
};

export function useReclamacoesConsulta(entrada: Entrada) {
  const { filtro, filtroInicial, recorte, onErro } = entrada;
  const lista = useBusca(
    entrada.initialItens,
    filtroDaLista(filtro, recorte),
    filtroInicial,
    listReclamacoes,
    onErro,
  );
  const painel = useBusca(
    entrada.initialPainel,
    filtro,
    filtroInicial,
    getReclamacaoPainel,
    onErro,
  );
  return {
    itens: lista.valor,
    painel: painel.valor,
    carregandoLista: lista.carregando,
    carregandoPainel: painel.carregando,
  };
}
