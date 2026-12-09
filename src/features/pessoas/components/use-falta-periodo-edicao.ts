'use client';

import { useRef, useState } from 'react';
import { FaltaPeriodoEdicao } from '@/domain/pessoas/falta-periodo-edicao';

export function useFaltaPeriodoEdicao(datasAtuais: string[]) {
  const edicao = useRef(new FaltaPeriodoEdicao());
  const [estado, setEstado] = useState(() => edicao.current.estadoInicial(datasAtuais));

  return {
    inicio: estado.inicio,
    fim: estado.fim,
    periodo: estado.periodo,
    dias: estado.dias,
    marcados: estado.marcados,
    erro: estado.erro,
    setInicio: (valor: string) => setEstado((atual) => edicao.current.aoMudarInicio(atual, valor)),
    setFim: (valor: string) => setEstado((atual) => edicao.current.aoMudarFim(atual, valor)),
    alternarPeriodo: (ligado: boolean) => setEstado((atual) => edicao.current.aoAlternarPeriodo(atual, ligado)),
    alternarDia: (data: string) => setEstado((atual) => edicao.current.aoAlternarDia(atual, data)),
    marcarTodos: () => setEstado((atual) => edicao.current.aoMarcarTodos(atual)),
  };
}
