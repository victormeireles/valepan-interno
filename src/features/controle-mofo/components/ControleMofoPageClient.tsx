'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { Toolbar } from '@/components/ui/Toolbar';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, ControleMofoTelaDados } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoClimaFaixa } from './ControleMofoClimaFaixa';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { ControleMofoFila } from './ControleMofoFila';
import { ControleMofoHistorico } from './ControleMofoHistorico';
import { ControleMofoNovoPacoteForm } from './ControleMofoNovoPacoteForm';

type ToastState = { tom: 'success' | 'error'; texto: string } | null;

export default function ControleMofoPageClient({ tela }: { tela: ControleMofoTelaDados }) {
  const [toast, setToast] = useState<ToastState>(null);
  const [novoAberto, setNovoAberto] = useState(false);
  const avisar: AvisoMofo = (tom, texto) => setToast({ tom, texto });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <Toolbar
        title="Controle de mofo"
        sticky={false}
        actions={
          tela.podeEditar ? (
            <Button icon="add" size="lg" className={ANEL_FOCO} onClick={() => setNovoAberto(true)}>
              Novo pacote
            </Button>
          ) : null
        }
      />
      {toast ? (
        <Toast tone={toast.tom} onClose={() => setToast(null)}>
          {toast.texto}
        </Toast>
      ) : null}
      <ControleMofoClimaFaixa tela={tela} onAviso={avisar} />
      <ControleMofoFila tela={tela} onAviso={avisar} />
      <ControleMofoHistorico tela={tela} />
      {novoAberto ? (
        <ControleMofoDialogo titulo="Novo pacote" onFechar={() => setNovoAberto(false)}>
          <ControleMofoNovoPacoteForm hoje={tela.hoje} produtos={tela.produtos} onAviso={avisar} />
        </ControleMofoDialogo>
      ) : null}
    </div>
  );
}
