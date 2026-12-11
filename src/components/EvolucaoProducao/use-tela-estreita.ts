'use client';

import { useEffect, useState } from 'react';

export function useTelaEstreita(): boolean {
  const [estreita, setEstreita] = useState(false);

  useEffect(() => {
    const consulta = window.matchMedia('(max-width: 639px)');
    const atualizar = () => setEstreita(consulta.matches);
    atualizar();
    consulta.addEventListener('change', atualizar);
    return () => consulta.removeEventListener('change', atualizar);
  }, []);

  return estreita;
}
