'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import type { AncoraPreview } from '@/features/controle-mofo/controle-mofo-foto-preview-posicao';
import { posicaoDicaDurabilidade } from '@/features/controle-mofo/controle-mofo-durabilidade-dica-posicao';
import { DICA_DURABILIDADE } from './ControleMofoDurabilidadeDica';

type Alvo = { id: string; posicao: { top: number; left: number } };
type DefinirAlvo = Dispatch<SetStateAction<Alvo | null>>;

export function useDurabilidadeDica() {
  const [hover, setHover] = useState<Alvo | null>(null);
  const [fixo, setFixo] = useState<Alvo | null>(null);
  useFecharNoScroll(hover, fixo, setHover, setFixo);
  useFecharFora(fixo, setFixo);

  const ativo = hover ?? fixo;
  return {
    fixoId: fixo?.id ?? null,
    ativoId: ativo?.id ?? null,
    posicao: ativo?.posicao ?? null,
    aoHover(id: string | null, elemento: HTMLElement | null) {
      setHover(id && elemento ? alvoDe(id, elemento) : null);
    },
    alternar(id: string, elemento: HTMLElement) {
      setFixo((atual) => (atual?.id === id ? null : alvoDe(id, elemento)));
    },
  };
}

function useFecharNoScroll(hover: Alvo | null, fixo: Alvo | null, setHover: DefinirAlvo, setFixo: DefinirAlvo) {
  useEffect(() => {
    if (!hover && !fixo) return undefined;
    const fechar = () => {
      setHover(null);
      setFixo(null);
    };
    window.addEventListener('scroll', fechar, true);
    return () => window.removeEventListener('scroll', fechar, true);
  }, [hover, fixo, setHover, setFixo]);
}

function useFecharFora(fixo: Alvo | null, setFixo: DefinirAlvo) {
  useEffect(() => {
    if (!fixo) return undefined;
    const aoPressionar = (evento: PointerEvent) => {
      const alvo = evento.target;
      if (alvo instanceof Element && alvo.closest('[data-durabilidade-barra]')) return;
      setFixo(null);
    };
    window.addEventListener('pointerdown', aoPressionar);
    return () => window.removeEventListener('pointerdown', aoPressionar);
  }, [fixo, setFixo]);
}

function alvoDe(id: string, elemento: HTMLElement): Alvo {
  return { id, posicao: posicaoDicaDurabilidade(ancoraDe(elemento), undefined, DICA_DURABILIDADE) };
}

function ancoraDe(elemento: HTMLElement): AncoraPreview {
  const rect = elemento.getBoundingClientRect();
  return { left: rect.left, right: rect.right, top: rect.top, height: rect.height };
}
