'use client';

import { useEffect, useRef, useState } from 'react';
import { useTelaEstreita } from './use-tela-estreita';

export function useEmbalagemDica() {
  const estreita = useTelaEstreita();
  const area = useRef<HTMLDivElement>(null);
  const [aberta, setAberta] = useState<string | null>(null);

  useEffect(() => {
    if (!aberta) return;
    const fecharFora = (event: PointerEvent) => {
      if (!area.current?.contains(event.target as Node)) setAberta(null);
    };
    const fecharTecla = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAberta(null);
    };
    document.addEventListener('pointerdown', fecharFora);
    document.addEventListener('keydown', fecharTecla);
    return () => {
      document.removeEventListener('pointerdown', fecharFora);
      document.removeEventListener('keydown', fecharTecla);
    };
  }, [aberta]);

  return {
    area,
    aberta,
    estreita,
    apontar(data: string) {
      if (!estreita) setAberta(data);
    },
    sair() {
      if (!estreita) setAberta(null);
    },
    alternar(data: string) {
      if (!estreita) return;
      setAberta((atual) => (atual === data ? null : data));
    },
  };
}
