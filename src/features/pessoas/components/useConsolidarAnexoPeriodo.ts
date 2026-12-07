'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { realocarAnexoFaltaPeriodo } from '@/app/actions/pessoas-faltas-actions';
import { FaltaAnexoPeriodo } from '@/domain/pessoas/falta-anexo-periodo';
import type { FaltaBloco } from '@/domain/pessoas/falta-periodo-bloco';

const regra = new FaltaAnexoPeriodo();

type Pendencia = { de: string; para: string };

type Resultado = { encerrados: string[]; moveu: string[]; falhou: boolean };

export function useConsolidarAnexoPeriodo(
  blocos: FaltaBloco[],
  onMudou: () => void,
  onAviso: (texto: string, ok: boolean) => void,
) {
  const chave = useMemo(() => pendenciasDe(blocos).map((item) => `${item.de}>${item.para}`).join('|'), [blocos]);
  const pendenciasRef = useRef<Pendencia[]>([]);
  const onMudouRef = useRef(onMudou);
  const onAvisoRef = useRef(onAviso);
  pendenciasRef.current = pendenciasDe(blocos);
  onMudouRef.current = onMudou;
  onAvisoRef.current = onAviso;
  const [encerrados, setEncerrados] = useState<ReadonlySet<string>>(new Set());
  const [noUltimo, setNoUltimo] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const atuais = pendenciasRef.current;
    if (atuais.length === 0) return;
    let ativo = true;
    void consolidar(atuais).then((resultado) => {
      if (!ativo) return;
      setEncerrados((atual) => unir(atual, resultado.encerrados));
      setNoUltimo((atual) => unir(atual, resultado.moveu));
      if (resultado.moveu.length > 0) onMudouRef.current();
      if (resultado.falhou) onAvisoRef.current('Não foi possível reunir o anexo do período.', false);
    });
    return () => {
      ativo = false;
    };
  }, [chave]);

  return {
    liberado: (bloco: FaltaBloco) => !regra.paraUltimoDia(bloco.dias) || encerrados.has(ultimoId(bloco)),
    noUltimo: (bloco: FaltaBloco) => ultimoTemAnexo(bloco) || noUltimo.has(ultimoId(bloco)),
  };
}

function pendenciasDe(blocos: FaltaBloco[]): Pendencia[] {
  return blocos.flatMap((bloco) => {
    const movimento = regra.paraUltimoDia(bloco.dias);
    return movimento ? [movimento] : [];
  });
}

function ultimoId(bloco: FaltaBloco): string {
  return bloco.dias[bloco.dias.length - 1]?.id ?? '';
}

function ultimoTemAnexo(bloco: FaltaBloco): boolean {
  return bloco.dias[bloco.dias.length - 1]?.temAnexo ?? false;
}

function unir(atual: ReadonlySet<string>, ids: string[]): ReadonlySet<string> {
  return new Set([...atual, ...ids]);
}

async function consolidar(pares: Pendencia[]): Promise<Resultado> {
  const encerrados: string[] = [];
  const moveu: string[] = [];
  let falhou = false;
  for (const par of pares) {
    const status = await realocarAnexoFaltaPeriodo(par.de, par.para);
    encerrados.push(par.para);
    if (status === 'movido') moveu.push(par.para);
    if (status === 'falhou') falhou = true;
  }
  return { encerrados, moveu, falhou };
}
