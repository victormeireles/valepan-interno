export const PREVIEW_FOTO_PX = 280;

const FOLGA_PX = 8;

export type AncoraPreview = {
  left: number;
  right: number;
  top: number;
  height: number;
};

export function posicaoPreviewFoto(
  ancora: AncoraPreview,
  viewport: { width: number; height: number } = viewportDaJanela(),
  caixa: { width: number; height: number } = { width: PREVIEW_FOTO_PX, height: PREVIEW_FOTO_PX },
): { top: number; left: number } {
  let left = ancora.left - caixa.width - FOLGA_PX;
  if (left < FOLGA_PX) left = ancora.right + FOLGA_PX;
  left = limitar(left, FOLGA_PX, viewport.width - caixa.width - FOLGA_PX);

  const top = ancora.top + ancora.height / 2 - caixa.height / 2;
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
