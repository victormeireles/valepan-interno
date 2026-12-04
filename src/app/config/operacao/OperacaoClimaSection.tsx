'use client';

import { useEffect, useState } from 'react';
import { Toast } from '@/components/ui/Toast';
import { ControleMofoClimaFaixa } from '@/features/controle-mofo/components/ControleMofoClimaFaixa';
import type { AvisoMofo, ControleMofoClimaPainel } from '@/features/controle-mofo/controle-mofo-tipos';

type ToastState = { tom: 'success' | 'error'; texto: string } | null;

export default function OperacaoClimaSection({ painel }: { painel: ControleMofoClimaPainel }) {
  const [toast, setToast] = useState<ToastState>(null);
  const avisar: AvisoMofo = (tom, texto) => setToast({ tom, texto });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <section className="mt-6" aria-labelledby="clima-mofo-titulo">
      <h2 id="clima-mofo-titulo" className="text-sm font-semibold text-stone-800">
        Clima do controle de mofo
      </h2>
      <p className="mt-1 mb-3 text-sm text-stone-600">
        Busca automática de Resende e cortes de chuva e calor.
      </p>
      {toast ? (
        <div className="mb-3">
          <Toast tone={toast.tom} onClose={() => setToast(null)}>
            {toast.texto}
          </Toast>
        </div>
      ) : null}
      <ControleMofoClimaFaixa tela={painel} onAviso={avisar} />
    </section>
  );
}
