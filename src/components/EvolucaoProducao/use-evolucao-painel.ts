'use client';

import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { EvolucaoPainel, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import {
  type AbaEvolucao,
  type FiltroEvolucaoLocal,
  type LeituraVolume,
  abaDaBusca,
  filtroDaBusca,
  filtroVazio,
  leituraDaBusca,
  queryApi,
  unidadeDaBusca,
  urlEvolucao,
} from './evolucao-url';

export function useEvolucaoPainel() {
  const params = useSearchParams();
  const [painel, setPainel] = useState<EvolucaoPainel | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [filtro, setFiltro] = useState<FiltroEvolucaoLocal>(() => filtroDaBusca(params));
  const [aba, setAba] = useState<AbaEvolucao>(() => abaDaBusca(params));
  const [semana, setSemana] = useState<string | null>(() => params.get('semana'));
  const [unidade, setUnidade] = useState<UnidadePainel>(() => unidadeDaBusca(params));
  const [leitura, setLeitura] = useState<LeituraVolume>(() => leituraDaBusca(params));
  const filtroRef = useRef(filtro);
  filtroRef.current = filtro;

  useEffect(() => {
    void carregar(filtroDaBusca(params));
    const aoVoltar = () => aplicarBusca(new URLSearchParams(window.location.search));
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
    // A carga inicial e o voltar do navegador leem a URL daquele instante.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function carregar(proximo: FiltroEvolucaoLocal) {
    if (Boolean(proximo.inicio) !== Boolean(proximo.fim)) {
      setErro('Informe o início e o fim do período.');
      return;
    }
    setCarregando(true);
    setErro(null);
    try {
      const resposta = await fetch(`/api/painel/evolucao-producao${queryApi(proximo)}`, { cache: 'no-store' });
      const corpo = (await resposta.json()) as EvolucaoPainel & { error?: string };
      if (!resposta.ok) throw new Error(corpo.error ?? 'Erro ao carregar a evolução.');
      setPainel(corpo);
    } catch (error) {
      setErro(error instanceof Error ? error.message : 'Erro ao carregar a evolução.');
    } finally {
      setCarregando(false);
    }
  }

  function aplicarBusca(busca: URLSearchParams) {
    const proximo = filtroDaBusca(busca);
    const mudou = queryApi(proximo) !== queryApi(filtroRef.current);
    setFiltro(proximo);
    setAba(abaDaBusca(busca));
    setUnidade(unidadeDaBusca(busca));
    setLeitura(leituraDaBusca(busca));
    setSemana(busca.get('semana'));
    if (mudou) void carregar(proximo);
  }

  function aplicar(proximo: FiltroEvolucaoLocal) {
    setFiltro(proximo);
    publicar({ filtro: proximo, aba, semana, unidade, leitura }, false);
    void carregar(proximo);
  }

  function mesAteOntem() {
    aplicar(filtroVazio());
  }

  function escolherAba(proxima: AbaEvolucao) {
    setAba(proxima);
    publicar({ filtro, aba: proxima, semana, unidade, leitura }, false);
  }

  function escolherSemana(inicio: string) {
    setSemana(inicio);
    publicar({ filtro, aba, semana: inicio, unidade, leitura }, false);
  }

  function escolherUnidade(proxima: UnidadePainel) {
    setUnidade(proxima);
    publicar({ filtro, aba, semana, unidade: proxima, leitura }, false);
  }

  function escolherLeitura(proxima: LeituraVolume) {
    setLeitura(proxima);
    publicar({ filtro, aba, semana, unidade, leitura: proxima }, false);
  }

  return {
    painel,
    erro,
    carregando,
    filtro,
    setFiltro,
    aba,
    unidade,
    leitura,
    semana,
    aplicar,
    mesAteOntem,
    escolherAba,
    escolherUnidade,
    escolherLeitura,
    escolherSemana,
    repetir: () => void carregar(filtro),
  };
}

function publicar(
  entrada: {
    filtro: FiltroEvolucaoLocal;
    aba: AbaEvolucao;
    semana: string | null;
    unidade: UnidadePainel;
    leitura: LeituraVolume;
  },
  substituir: boolean,
) {
  const url = urlEvolucao(entrada);
  if (`${window.location.pathname}${window.location.search}` === url) return;
  if (substituir) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
}
