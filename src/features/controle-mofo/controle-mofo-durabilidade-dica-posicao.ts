import type { AncoraPreview } from '@/features/controle-mofo/controle-mofo-foto-preview-posicao';

const FOLGA_PX = 8;

export function posicaoDicaDurabilidade(
  ancora: AncoraPreview,
  viewport: { width: number; height: number } = viewportDaJanela(),
  caixa: { width: number; height: number } = { width: 240, height: 88 },
): { top: number; left: number } {
  const centro = ancora.left + (ancora.right - ancora.left) / 2;
  const left = limitar(centro - caixa.width / 2, FOLGA_PX, viewport.width - caixa.width - FOLGA_PX);
  const acima = ancora.top - caixa.height - FOLGA_PX;
  const top = acima >= FOLGA_PX ? acima : ancora.top + ancora.height + FOLGA_PX;
  return {
    top: limitar(top, FOLGA_PX, viewport.height - caixa.height - FOLGA_PX),
    left,
  };
}

function limitar(valor: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, valor));
}

function viewportDaJanela(): { width: number; height: number } {
  if (typeof window === 'undefined') return { width: 1280, height: 800 };
  return { width: window.innerWidth, height: window.innerHeight };
}
