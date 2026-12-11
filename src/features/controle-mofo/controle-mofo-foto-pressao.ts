export const PRESSAO_MINIATURA_MS = 400;

const ARRASTO_PX = 12;

export class PressaoMiniatura {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private origem: { x: number; y: number } | null = null;
  private segurou = false;
  private arrastou = false;

  iniciar(x: number, y: number, aoSegurar: () => void): void {
    this.cancelar();
    this.segurou = false;
    this.arrastou = false;
    this.origem = { x, y };
    this.timer = setTimeout(() => {
      this.segurou = true;
      this.timer = null;
      aoSegurar();
    }, PRESSAO_MINIATURA_MS);
  }

  mover(x: number, y: number): boolean {
    if (!this.origem) return false;
    const afastou = Math.hypot(x - this.origem.x, y - this.origem.y) > ARRASTO_PX;
    if (!afastou) return false;
    this.arrastou = true;
    this.segurou = false;
    this.cancelar();
    return true;
  }

  soltar(): boolean {
    const segurou = this.segurou;
    this.cancelar();
    return segurou;
  }

  interromper(): boolean {
    const segurou = this.segurou;
    this.cancelar();
    if (segurou) this.arrastou = true;
    this.segurou = false;
    return segurou;
  }

  consumirClique(): boolean {
    const ignorar = this.segurou || this.arrastou;
    this.segurou = false;
    this.arrastou = false;
    return ignorar;
  }

  cancelar(): void {
    if (this.timer != null) clearTimeout(this.timer);
    this.timer = null;
    this.origem = null;
  }
}
