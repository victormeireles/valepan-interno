import { describe, expect, it } from 'vitest';
import { posicaoDicaDurabilidade } from './controle-mofo-durabilidade-dica-posicao';

const TELA = { width: 1280, height: 800 };
const CAIXA = { width: 240, height: 104 };

describe('posicaoDicaDurabilidade', () => {
  it('abre acima da barra, centralizada', () => {
    expect(
      posicaoDicaDurabilidade({ left: 400, right: 424, top: 300, height: 160 }, TELA, CAIXA),
    ).toEqual({ top: 188, left: 292 });
  });

  it('prende o cartão na borda esquerda', () => {
    expect(
      posicaoDicaDurabilidade({ left: 10, right: 34, top: 300, height: 160 }, TELA, CAIXA).left,
    ).toBe(8);
  });

  it('abre abaixo quando não cabe acima', () => {
    expect(
      posicaoDicaDurabilidade({ left: 400, right: 424, top: 20, height: 160 }, TELA, CAIXA).top,
    ).toBe(188);
  });
});
