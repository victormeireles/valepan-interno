import { describe, expect, it } from 'vitest';
import { posicaoPreviewFoto } from './controle-mofo-foto-preview-posicao';

const TELA = { width: 1280, height: 800 };

describe('posicaoPreviewFoto', () => {
  it('abre à esquerda da miniatura quando cabe', () => {
    expect(
      posicaoPreviewFoto({ left: 500, right: 548, top: 300, height: 48 }, TELA),
    ).toEqual({ top: 184, left: 212 });
  });

  it('abre à direita quando não cabe à esquerda', () => {
    expect(
      posicaoPreviewFoto({ left: 10, right: 58, top: 300, height: 48 }, TELA),
    ).toEqual({ top: 184, left: 66 });
  });

  it('prende a prévia dentro da tela', () => {
    expect(
      posicaoPreviewFoto({ left: 10, right: 58, top: 700, height: 48 }, TELA).top,
    ).toBe(512);
  });

  it('aceita o tamanho do cartão', () => {
    expect(
      posicaoPreviewFoto({ left: 400, right: 424, top: 200, height: 160 }, TELA, { width: 240, height: 64 }),
    ).toEqual({ top: 248, left: 152 });
  });

  it('encosta na folga quando a prévia é maior que a tela', () => {
    expect(
      posicaoPreviewFoto({ left: 10, right: 58, top: 40, height: 48 }, { width: 200, height: 200 }),
    ).toEqual({ top: 8, left: 8 });
  });
});
