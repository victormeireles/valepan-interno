import {
  aplicarZoom,
  distanciaPontos,
  fatorPinch,
  fatorRoda,
  limitarPan,
  medirQuadro,
  ZOOM_MIN,
  type EstadoZoom,
  type Ponto,
  type TamanhoQuadro,
} from './controle-mofo-foto-zoom';

type Pinça = { distancia: number; zoom: number };
type Arraste = { x: number; y: number; panX: number; panY: number };

export class GestoZoomFoto {
  private pinça: Pinça | null = null;
  private arraste: Arraste | null = null;

  iniciarToques(pontos: Ponto[], estado: EstadoZoom): void {
    if (pontos.length >= 2) {
      this.arraste = null;
      this.pinça = { distancia: distanciaPontos(pontos[0], pontos[1]), zoom: estado.zoom };
      return;
    }
    this.pinça = null;
    if (pontos.length === 1 && estado.zoom > ZOOM_MIN) {
      this.arraste = { x: pontos[0].x, y: pontos[0].y, panX: estado.x, panY: estado.y };
    }
  }

  moverToques(pontos: Ponto[], estado: EstadoZoom, quadro: TamanhoQuadro): EstadoZoom | null {
    if (pontos.length >= 2) return this.moverPinça(pontos, estado, quadro);
    if (pontos.length === 1 && this.arraste) return this.aplicarArraste(pontos[0], estado, quadro);
    return null;
  }

  iniciarArraste(x: number, y: number, estado: EstadoZoom): boolean {
    if (estado.zoom <= ZOOM_MIN) return false;
    this.arraste = { x, y, panX: estado.x, panY: estado.y };
    return true;
  }

  moverArraste(x: number, y: number, estado: EstadoZoom, quadro: TamanhoQuadro): EstadoZoom | null {
    if (!this.arraste) return null;
    return this.aplicarArraste({ x, y }, estado, quadro);
  }

  soltarArraste(): void {
    this.arraste = null;
  }

  soltarToque(): void {
    this.pinça = null;
    this.arraste = null;
  }

  private moverPinça(pontos: Ponto[], estado: EstadoZoom, quadro: TamanhoQuadro): EstadoZoom | null {
    if (!this.pinça) {
      this.iniciarToques(pontos, estado);
      return null;
    }
    const zoom = this.pinça.zoom * fatorPinch(this.pinça.distancia, distanciaPontos(pontos[0], pontos[1]));
    return aplicarZoom(estado, zoom, quadro);
  }

  private aplicarArraste(ponto: Ponto, estado: EstadoZoom, quadro: TamanhoQuadro): EstadoZoom {
    const arraste = this.arraste;
    if (!arraste) return estado;
    const pan = limitarPan(
      { x: arraste.panX + (ponto.x - arraste.x), y: arraste.panY + (ponto.y - arraste.y) },
      estado.zoom,
      quadro,
    );
    return { zoom: estado.zoom, x: pan.x, y: pan.y };
  }
}

export function vincularGestosZoom(
  quadro: HTMLElement,
  ler: () => EstadoZoom,
  gravar: (estado: EstadoZoom) => void,
  gesto: GestoZoomFoto,
): () => void {
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    const atual = ler();
    gravar(aplicarZoom(atual, atual.zoom * fatorRoda(event.deltaY), medirQuadro(quadro)));
  };
  const onTouchStart = (event: TouchEvent) => {
    gesto.iniciarToques(pontosDe(event.touches), ler());
  };
  const onTouchMove = (event: TouchEvent) => {
    const atual = ler();
    if (event.touches.length >= 2 || atual.zoom > ZOOM_MIN) event.preventDefault();
    const proximo = gesto.moverToques(pontosDe(event.touches), atual, medirQuadro(quadro));
    if (proximo) gravar(proximo);
  };
  const onTouchEnd = (event: TouchEvent) => {
    if (event.touches.length === 0) {
      gesto.soltarToque();
      return;
    }
    gesto.iniciarToques(pontosDe(event.touches), ler());
  };

  quadro.addEventListener('wheel', onWheel, { passive: false });
  quadro.addEventListener('touchstart', onTouchStart, { passive: true });
  quadro.addEventListener('touchmove', onTouchMove, { passive: false });
  quadro.addEventListener('touchend', onTouchEnd);
  quadro.addEventListener('touchcancel', onTouchEnd);
  return () => desvincular(quadro, onWheel, onTouchStart, onTouchMove, onTouchEnd);
}

function desvincular(
  quadro: HTMLElement,
  onWheel: (event: WheelEvent) => void,
  onTouchStart: (event: TouchEvent) => void,
  onTouchMove: (event: TouchEvent) => void,
  onTouchEnd: (event: TouchEvent) => void,
): void {
  quadro.removeEventListener('wheel', onWheel);
  quadro.removeEventListener('touchstart', onTouchStart);
  quadro.removeEventListener('touchmove', onTouchMove);
  quadro.removeEventListener('touchend', onTouchEnd);
  quadro.removeEventListener('touchcancel', onTouchEnd);
}

function pontosDe(touches: TouchList): Ponto[] {
  return Array.from(touches, (toque) => ({ x: toque.clientX, y: toque.clientY }));
}
