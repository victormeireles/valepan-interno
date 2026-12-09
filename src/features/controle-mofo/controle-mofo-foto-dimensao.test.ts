import { describe, expect, it } from 'vitest';
import { ControleMofoFotoDimensao } from './controle-mofo-foto-dimensao';

const ALVO = 350 * 1024;

describe('ControleMofoFotoDimensao', () => {
  const dimensao = new ControleMofoFotoDimensao();

  it('encaixa foto de celular no lado máximo', () => {
    expect(dimensao.ajustar(3072, 4080)).toEqual({ largura: 964, altura: 1280 });
    expect(dimensao.ajustar(4080, 3072)).toEqual({ largura: 1280, altura: 964 });
  });

  it('mantém foto que já cabe', () => {
    expect(dimensao.ajustar(720, 1280)).toEqual({ largura: 720, altura: 1280 });
    expect(dimensao.jaCabe(720, 1280, 97 * 1024, ALVO)).toBe(true);
  });

  it('marca foto grande para reduzir', () => {
    expect(dimensao.jaCabe(3072, 4080, 3_400_000, ALVO)).toBe(false);
    expect(dimensao.jaCabe(1280, 960, ALVO + 1, ALVO)).toBe(false);
  });
});
