export const ZOOM_MIN = 1;
export const ZOOM_MAX = 4;

const ZOOM_PASSOS = [1, 1.5, 2, 3, 4] as const;
const FATOR_RODA = 1.12;

export type EstadoZoom = { zoom: number; x: number; y: number };
export type TamanhoQuadro = { width: number; height: number };
export type Ponto = { x: number; y: number };

export function limitarZoom(valor: number): number {
  if (!Number.isFinite(valor)) return ZOOM_MIN;
  const limitado = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, valor));
  return Math.round(limitado * 1000) / 1000;
}

export function zoomPorPasso(atual: number, direcao: -1 | 1): number {
  const zoom = limitarZoom(atual);
  if (direcao > 0) return ZOOM_PASSOS.find((passo) => passo > zoom + 0.001) ?? ZOOM_MAX;
  return [...ZOOM_PASSOS].reverse().find((passo) => passo < zoom - 0.001) ?? ZOOM_MIN;
}

export function fatorRoda(deltaY: number): number {
  if (deltaY === 0) return 1;
  return deltaY < 0 ? FATOR_RODA : 1 / FATOR_RODA;
}

export function fatorPinch(distanciaInicial: number, distanciaAtual: number): number {
  if (distanciaInicial <= 0 || !Number.isFinite(distanciaAtual)) return 1;
  return distanciaAtual / distanciaInicial;
}

export function distanciaPontos(a: Ponto, b: Ponto): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function limitarPan(pan: Ponto, zoom: number, quadro: TamanhoQuadro): Ponto {
  if (zoom <= ZOOM_MIN || quadro.width <= 0 || quadro.height <= 0) return { x: 0, y: 0 };
  const folgaX = (quadro.width * (zoom - 1)) / 2;
  const folgaY = (quadro.height * (zoom - 1)) / 2;
  return {
    x: limitar(pan.x, -folgaX, folgaX),
    y: limitar(pan.y, -folgaY, folgaY),
  };
}

export function aplicarZoom(atual: EstadoZoom, zoom: number, quadro: TamanhoQuadro): EstadoZoom {
  const proximo = limitarZoom(zoom);
  if (proximo <= ZOOM_MIN) return { zoom: ZOOM_MIN, x: 0, y: 0 };
  const pan = limitarPan({ x: atual.x, y: atual.y }, proximo, quadro);
  return { zoom: proximo, x: pan.x, y: pan.y };
}

export function percentualZoom(zoom: number): string {
  return `${Math.round(limitarZoom(zoom) * 100)}%`;
}

export function passoDaTecla(tecla: string): -1 | 0 | 1 | null {
  if (tecla === '+' || tecla === '=') return 1;
  if (tecla === '-' || tecla === '_') return -1;
  if (tecla === '0') return 0;
  return null;
}

export function medirQuadro(elemento: HTMLElement | null): TamanhoQuadro {
  if (!elemento) return { width: 0, height: 0 };
  return { width: elemento.clientWidth, height: elemento.clientHeight };
}

function limitar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}
