'use client';

import { exportarColaboradoresExcel } from '@/app/actions/pessoas-planilha-actions';
import { BaixarArquivoBotao } from './BaixarArquivoBotao';

const TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function BaixarColaboradoresExcel({ onErro }: { onErro: (texto: string) => void }) {
  return (
    <BaixarArquivoBotao
      rotulo="Baixar Excel"
      nomeArquivo="colaboradores.xlsx"
      gerar={gerar}
      onErro={() => onErro('Erro ao baixar Excel.')}
    />
  );
}

async function gerar(): Promise<Blob> {
  const bytes = Uint8Array.from(atob(await exportarColaboradoresExcel()), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: TIPO });
}
