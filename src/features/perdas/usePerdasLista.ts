'use client';

import { useCallback, useRef, useState } from 'react';
import { listarPerdas } from '@/app/actions/producao-perda-actions';
import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import { periodoBuscavel } from '@/domain/producao-perda/producao-perda-periodo';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';

export type EntradaUsePerdasLista = {
  etapa: ProducaoPerdaEtapa;
  inicio: string;
  fim: string;
  perdas: ProducaoPerdaRegistro[];
  aoFalharCarga: () => void;
};

/** Lista e filtro de período: o período aplicado só muda quando a busca é válida. */
export function usePerdasLista(entrada: EntradaUsePerdasLista) {
  const { etapa, aoFalharCarga } = entrada;
  const [perdas, setPerdas] = useState(entrada.perdas);
  const [inicio, setInicio] = useState(entrada.inicio);
  const [fim, setFim] = useState(entrada.fim);
  const [periodoInvalido, setPeriodoInvalido] = useState(false);
  const periodoAplicado = useRef({ inicio: entrada.inicio, fim: entrada.fim });
  const ultimaBusca = useRef(0);

  /** `true` se a action respondeu (ou a busca ficou obsoleta); `false` se lançou. */
  const buscarPerdas = useCallback(
    async (novoInicio: string, novoFim: string): Promise<boolean> => {
      const numeroDaBusca = ++ultimaBusca.current;
      try {
        const resultado = await listarPerdas(etapa, novoInicio, novoFim);
        if (numeroDaBusca !== ultimaBusca.current) return true;
        periodoAplicado.current = { inicio: novoInicio, fim: novoFim };
        setPerdas(resultado);
        return true;
      } catch {
        return false;
      }
    },
    [etapa],
  );

  const buscar = useCallback(
    async (novoInicio: string, novoFim: string) => {
      const numeroDaBusca = ultimaBusca.current + 1;
      const atualizou = await buscarPerdas(novoInicio, novoFim);
      if (!atualizou && numeroDaBusca === ultimaBusca.current) aoFalharCarga();
    },
    [buscarPerdas, aoFalharCarga],
  );

  const alterarPeriodo = useCallback(
    (novoInicio: string, novoFim: string) => {
      setInicio(novoInicio);
      setFim(novoFim);
      if (!periodoBuscavel(novoInicio, novoFim)) {
        setPeriodoInvalido(true);
        return;
      }
      setPeriodoInvalido(false);
      void buscar(novoInicio, novoFim);
    },
    [buscar],
  );

  /** Recarrega o período aplicado sem avisar erro: quem chama decide o texto do aviso. */
  const recarregar = useCallback(
    () => buscarPerdas(periodoAplicado.current.inicio, periodoAplicado.current.fim),
    [buscarPerdas],
  );

  const lerPeriodoAplicado = useCallback(() => periodoAplicado.current, []);

  return { perdas, inicio, fim, periodoInvalido, lerPeriodoAplicado, alterarPeriodo, recarregar };
}
