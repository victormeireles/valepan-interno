export type TamanhoFotoMofo = {
  largura: number;
  altura: number;
};

export class ControleMofoFotoDimensao {
  constructor(private readonly ladoMax = 1280) {}

  ajustar(largura: number, altura: number): TamanhoFotoMofo {
    const lado = Math.max(largura, altura);
    if (lado <= this.ladoMax || lado === 0) return { largura, altura };
    const escala = this.ladoMax / lado;
    return {
      largura: Math.max(1, Math.round(largura * escala)),
      altura: Math.max(1, Math.round(altura * escala)),
    };
  }

  jaCabe(largura: number, altura: number, bytes: number, alvoBytes: number): boolean {
    return bytes <= alvoBytes && largura <= this.ladoMax && altura <= this.ladoMax;
  }
}
