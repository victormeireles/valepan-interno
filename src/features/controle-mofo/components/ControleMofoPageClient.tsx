'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Toast } from '@/components/ui/Toast';
import { Toolbar } from '@/components/ui/Toolbar';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, ControleMofoTelaDados, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoAbas } from './ControleMofoAbas';
import { ControleMofoDurabilidadeGrafico } from './ControleMofoDurabilidadeGrafico';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { ControleMofoFila } from './ControleMofoFila';
import { ControleMofoHistorico } from './ControleMofoHistorico';
import { ControleMofoNovoPacoteForm } from './ControleMofoNovoPacoteForm';
import { ControleMofoPacoteMutacoes } from './ControleMofoPacoteMutacoes';
import { useAbaMofo } from './use-aba-mofo';

type ToastState = { tom: 'success' | 'error'; texto: string } | null;

export default function ControleMofoPageClient({ tela }: { tela: ControleMofoTelaDados }) {
  const [toast, setToast] = useState<ToastState>(null);
  const [novoAberto, setNovoAberto] = useState(false);
  const [editando, setEditando] = useState<PacoteTela | null>(null);
  const [excluindo, setExcluindo] = useState<PacoteTela | null>(null);
  const { aba, ir } = useAbaMofo();
  const avisar: AvisoMofo = (tom, texto) => setToast({ tom, texto });

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
      <Toolbar
        title={
          <>
            Controle de lotes
            <span className="mt-1 block text-sm font-normal tracking-normal text-stone-600">
              {controleMofoApresentacao.textoDia(tela.hoje)}
            </span>
          </>
        }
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
      <ControleMofoDurabilidadeGrafico pacotes={tela.pacotes} hoje={tela.hoje} />
      <ControleMofoAbas aba={aba} onChange={ir} />
      <div role="tabpanel" id="painel-mofo-observacao" aria-labelledby="aba-mofo-observacao" hidden={aba !== 'observacao'}>
        <ControleMofoFila
          tela={tela}
          onAviso={avisar}
          onEditar={setEditando}
          onExcluir={setExcluindo}
        />
      </div>
      <div role="tabpanel" id="painel-mofo-nao-conforme" aria-labelledby="aba-mofo-nao-conforme" hidden={aba !== 'nao-conforme'}>
        <ControleMofoHistorico
          tela={tela}
          situacao="mofou"
          titulo="Não conforme"
          onAviso={avisar}
          onEditar={setEditando}
          onExcluir={setExcluindo}
        />
      </div>
      <div role="tabpanel" id="painel-mofo-encerrados" aria-labelledby="aba-mofo-encerrados" hidden={aba !== 'encerrados'}>
        <ControleMofoHistorico
          tela={tela}
          situacao="encerrado"
          titulo="Encerrados"
          onAviso={avisar}
          onEditar={setEditando}
          onExcluir={setExcluindo}
        />
      </div>
      {novoAberto ? (
        <ControleMofoDialogo titulo="Novo pacote" onFechar={() => setNovoAberto(false)}>
          <ControleMofoNovoPacoteForm hoje={tela.hoje} produtos={tela.produtos} onAviso={avisar} />
        </ControleMofoDialogo>
      ) : null}
      <ControleMofoPacoteMutacoes
        editando={editando}
        excluindo={excluindo}
        hoje={tela.hoje}
        produtos={tela.produtos}
        fotos={tela.fotos}
        onAviso={avisar}
        onFecharEditar={() => setEditando(null)}
        onFecharExcluir={() => setExcluindo(null)}
      />
    </div>
  );
}
