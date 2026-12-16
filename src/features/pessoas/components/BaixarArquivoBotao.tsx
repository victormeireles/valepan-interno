'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';

type Props = {
  rotulo: string;
  nomeArquivo: string;
  gerar: () => Promise<Blob>;
  onErro: () => void;
};

export function BaixarArquivoBotao({ rotulo, nomeArquivo, gerar, onErro }: Props) {
  const [baixando, setBaixando] = useState(false);

  async function baixar() {
    setBaixando(true);
    try {
      salvar(await gerar(), nomeArquivo);
    } catch {
      onErro();
    } finally {
      setBaixando(false);
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      icon="download"
      fullWidth
      className="sm:w-auto"
      disabled={baixando}
      onClick={() => void baixar()}
    >
      {baixando ? 'Baixando...' : rotulo}
    </Button>
  );
}

function salvar(arquivo: Blob, nome: string): void {
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  link.click();
  URL.revokeObjectURL(url);
}
