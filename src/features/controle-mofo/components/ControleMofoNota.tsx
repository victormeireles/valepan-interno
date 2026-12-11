'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ANEL_FOCO } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { posicaoDicaDurabilidade } from '@/features/controle-mofo/controle-mofo-durabilidade-dica-posicao';
import { controleMofoBuscaTexto } from '@/features/controle-mofo/controle-mofo-busca-texto';
import type { PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';

const LARGURA = 288;

export function ControleMofoNotaPacote({ pacote }: { pacote: PacoteTela }) {
  const nota = controleMofoBuscaTexto.nota(pacote);
  if (!nota) return null;
  const detalhe = pacote.situacao === 'mofou';
  return (
    <ControleMofoNota
      texto={nota}
      icone="notes"
      titulo={detalhe ? 'Detalhe' : 'Observação'}
      abrir={detalhe ? 'Ver detalhe' : 'Ver observação'}
      fechar={detalhe ? 'Fechar detalhe' : 'Fechar observação'}
    />
  );
}

export function ControleMofoDiaPacote({ pacote }: { pacote: PacoteTela }) {
  if (!pacote.contextoDia) return null;
  return (
    <ControleMofoNota
      texto={pacote.contextoDia}
      icone="event_note"
      titulo="No dia"
      abrir="Ver o que houve no dia"
      fechar="Fechar o que houve no dia"
    />
  );
}

export function ControleMofoDataProducao({ pacote, texto }: { pacote: PacoteTela; texto: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="font-mono tabular-nums">{texto}</span>
      <ControleMofoDiaPacote pacote={pacote} />
    </span>
  );
}

function ControleMofoNota({
  texto,
  icone,
  titulo,
  abrir,
  fechar,
}: {
  texto: string;
  icone: string;
  titulo: string;
  abrir: string;
  fechar: string;
}) {
  const painelId = useId();
  const botaoRef = useRef<HTMLButtonElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const fixoRef = useRef(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [fixo, setFixo] = useState(false);

  const ocultar = useCallback((devolverFoco = false) => {
    fixoRef.current = false;
    setFixo(false);
    setPos(null);
    if (devolverFoco) botaoRef.current?.focus();
  }, []);

  const posicionar = (element: HTMLElement, altura: number) => {
    const rect = element.getBoundingClientRect();
    setPos(posicaoDicaDurabilidade(
      { left: rect.left, right: rect.right, top: rect.top, height: rect.height },
      undefined,
      { width: LARGURA, height: altura },
    ));
  };

  useLayoutEffect(() => {
    if (!pos || !botaoRef.current || !painelRef.current) return;
    const altura = painelRef.current.getBoundingClientRect().height;
    const rect = botaoRef.current.getBoundingClientRect();
    const proxima = posicaoDicaDurabilidade(
      { left: rect.left, right: rect.right, top: rect.top, height: rect.height },
      undefined,
      { width: LARGURA, height: altura },
    );
    if (Math.abs(proxima.top - pos.top) > 1 || Math.abs(proxima.left - pos.left) > 1) setPos(proxima);
  }, [pos, texto]);

  useEffect(() => {
    if (!pos) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') ocultar(true);
    };
    const onDown = (event: MouseEvent) => {
      const alvo = event.target as Node;
      if (botaoRef.current?.contains(alvo) || painelRef.current?.contains(alvo)) return;
      ocultar();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousedown', onDown);
    };
  }, [pos, ocultar]);

  const aberto = pos !== null;
  return (
    <>
      <button
        ref={botaoRef}
        type="button"
        className={`${ANEL_FOCO} inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-[9px] transition-colors duration-150 motion-reduce:transition-none ${aberto ? 'bg-amber-50 text-amber-800' : 'text-stone-500 hover:bg-stone-100 hover:text-stone-800'}`}
        aria-label={fixo ? fechar : abrir}
        aria-expanded={aberto}
        aria-controls={painelId}
        onMouseEnter={(event) => posicionar(event.currentTarget, 96)}
        onMouseLeave={() => {
          if (!fixoRef.current) setPos(null);
        }}
        onClick={(event) => {
          event.stopPropagation();
          if (fixoRef.current) {
            ocultar();
            return;
          }
          posicionar(event.currentTarget, 96);
          fixoRef.current = true;
          setFixo(true);
        }}
      >
        <span className="material-icons text-[22px]" aria-hidden="true">{icone}</span>
      </button>
      {pos ? <PainelNota id={painelId} texto={texto} titulo={titulo} pos={pos} fixo={fixo} painelRef={painelRef} /> : null}
    </>
  );
}

function PainelNota({
  id,
  texto,
  titulo,
  pos,
  fixo,
  painelRef,
}: {
  id: string;
  texto: string;
  titulo: string;
  pos: { top: number; left: number };
  fixo: boolean;
  painelRef: RefObject<HTMLDivElement | null>;
}) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      id={id}
      ref={painelRef}
      role={fixo ? 'dialog' : 'tooltip'}
      aria-label={titulo}
      style={{ top: pos.top, left: pos.left, width: LARGURA }}
      className={`fixed z-[70] max-h-52 overflow-y-auto rounded-xl border border-stone-200 bg-white p-3 shadow-[0_12px_24px_-6px_rgb(28_25_23/0.18)] ${fixo ? '' : 'pointer-events-none'}`}
    >
      <p className="whitespace-pre-wrap text-sm leading-6 text-stone-800">{texto}</p>
    </div>,
    document.body,
  );
}
