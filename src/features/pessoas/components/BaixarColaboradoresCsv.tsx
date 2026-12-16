'use client';

import { exportarColaboradoresCsv } from '@/app/actions/pessoas-csv-actions';
import { BaixarArquivoBotao } from './BaixarArquivoBotao';

/** Sem esta marca, o Excel abre o arquivo com os acentos trocados. */
const MARCA_UTF8 = '﻿';

/** Todos os cadastros, inclusive desligados, com CPF, regime, CNPJ e razão social. */
export function BaixarColaboradoresCsv({ onErro }: { onErro: (texto: string) => void }) {
  return (
    <BaixarArquivoBotao
      rotulo="Baixar CSV"
      nomeArquivo="colaboradores.csv"
      gerar={gerar}
      onErro={() => onErro('Erro ao baixar CSV.')}
    />
  );
}

async function gerar(): Promise<Blob> {
  return new Blob([MARCA_UTF8, await exportarColaboradoresCsv()], { type: 'text/csv;charset=utf-8' });
}
