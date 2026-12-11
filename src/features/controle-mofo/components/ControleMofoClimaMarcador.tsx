'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import { posicaoDicaDurabilidade } from '@/features/controle-mofo/controle-mofo-durabilidade-dica-posicao';
import type { ClimaDiaTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoClimaIcone } from './ControleMofoClimaIcone';

const LARGURA = 240;

export function ControleMofoClimaMarcador({ dia }: { dia: ClimaDiaTela | undefined }) {
  const marcador = controleMofoApresentacao.marcadorClima(dia);
  const legenda = controleMofoApresentacao.legendaClima(marcador);
  const painel = usePainelClima();
  return (
    <>
      <button
        ref={painel.botaoRef}
        type="button"
        className={`${ANEL_FOCO} inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-[9px] text-stone-700 transition-colors duration-150 motion-reduce:transition-none hover:bg-stone-100`}
        aria-label={painel.fixo ? 'Fechar clima' : legenda}
        aria-expanded={painel.aberto}
        aria-controls={painel.painelId}
        onMouseEnter={(event) => painel.posicionar(event.currentTarget)}
        onMouseLeave={painel.aoSair}
        onClick={(event) => {
          event.stopPropagation();
          painel.alternar(event.currentTarget);
        }}
      >
        <ControleMofoClimaIcone icone={marcador.icone} calor={marcador.calor} />
      </button>
      {painel.pos ? (
        <PainelClima
          id={painel.painelId}
          pos={painel.pos}
          fixo={painel.fixo}
          painelRef={painel.painelRef}
          rotulo={marcador.rotulo}
          minima={marcador.minima}
          maxima={marcador.maxima}
          milimetros={marcador.milimetros}
        />
      ) : null}
    </>
  );
}

function usePainelClima() {
  const painelId = useId();
  const botaoRef = useRef<HTMLButtonElement>(null);
  const painelRef = useRef<HTMLDivElement>(null);
  const fixoRef = useRef(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [fixo, setFixo] = useState(false);
  const ocultar = useOcultarPainel(botaoRef, fixoRef, setFixo, setPos);
  useAjusteAltura(pos, botaoRef, painelRef, setPos);
  useFecharAoSair(pos, botaoRef, painelRef, ocultar);

  const posicionar = (element: HTMLElement) => setPos(caixaDe(element.getBoundingClientRect(), 120));
  const alternar = (element: HTMLElement) => {
    if (fixoRef.current) {
      ocultar();
      return;
    }
    posicionar(element);
    fixoRef.current = true;
    setFixo(true);
  };

  return {
    painelId,
    botaoRef,
    painelRef,
    pos,
    fixo,
    aberto: pos !== null,
    posicionar,
    aoSair: () => {
      if (!fixoRef.current) setPos(null);
    },
    alternar,
  };
}

function useOcultarPainel(
  botaoRef: RefObject<HTMLButtonElement | null>,
  fixoRef: RefObject<boolean>,
  setFixo: (fixo: boolean) => void,
  setPos: (pos: { top: number; left: number } | null) => void,
) {
  return useCallback((devolverFoco = false) => {
    fixoRef.current = false;
    setFixo(false);
    setPos(null);
    if (devolverFoco) botaoRef.current?.focus();
  }, [botaoRef, fixoRef, setFixo, setPos]);
}

function useAjusteAltura(
  pos: { top: number; left: number } | null,
  botaoRef: RefObject<HTMLButtonElement | null>,
  painelRef: RefObject<HTMLDivElement | null>,
  setPos: (pos: { top: number; left: number }) => void,
) {
  useLayoutEffect(() => {
    if (!pos || !botaoRef.current || !painelRef.current) return;
    const altura = painelRef.current.getBoundingClientRect().height;
    const proxima = caixaDe(botaoRef.current.getBoundingClientRect(), altura);
    if (Math.abs(proxima.top - pos.top) > 1 || Math.abs(proxima.left - pos.left) > 1) setPos(proxima);
  }, [pos, botaoRef, painelRef, setPos]);
}

function useFecharAoSair(
  pos: { top: number; left: number } | null,
  botaoRef: RefObject<HTMLButtonElement | null>,
  painelRef: RefObject<HTMLDivElement | null>,
  ocultar: (devolverFoco?: boolean) => void,
) {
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
  }, [pos, botaoRef, painelRef, ocultar]);
}

function caixaDe(rect: DOMRect, altura: number) {
  return posicaoDicaDurabilidade(
    { left: rect.left, right: rect.right, top: rect.top, height: rect.height },
    undefined,
    { width: LARGURA, height: altura },
  );
}

function PainelClima({
  id,
  pos,
  fixo,
  painelRef,
  rotulo,
  minima,
  maxima,
  milimetros,
}: {
  id: string;
  pos: { top: number; left: number };
  fixo: boolean;
  painelRef: RefObject<HTMLDivElement | null>;
  rotulo: string;
  minima: string | null;
  maxima: string | null;
  milimetros: string | null;
}) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      id={id}
      ref={painelRef}
      role={fixo ? 'dialog' : 'tooltip'}
      aria-label={rotulo}
      style={{ top: pos.top, left: pos.left, width: LARGURA }}
      className={`fixed z-[70] rounded-xl border border-stone-200 bg-white p-3 shadow-[0_12px_24px_-6px_rgb(28_25_23/0.18)] ${fixo ? '' : 'pointer-events-none'}`}
    >
      <p className="text-sm font-medium text-stone-900">{rotulo}</p>
      {minima && maxima && milimetros ? (
        <dl className="mt-2 flex flex-col gap-1">
          <Medida rotulo="Mínima" valor={minima} />
          <Medida rotulo="Máxima" valor={maxima} />
          <Medida rotulo="Chuva" valor={milimetros} />
        </dl>
      ) : null}
    </div>,
    document.body,
  );
}

function Medida({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-[0.6875rem] font-medium uppercase tracking-[0.08em] text-stone-500">{rotulo}</dt>
      <dd className="font-mono text-sm tabular-nums text-stone-800">{valor}</dd>
    </div>
  );
}
