import { describe, expect, it } from 'vitest';
import {
  formatarQuantidade,
  parseQuantidade,
  textoCampoQuantidade,
} from './producao-perda-quantidade';

describe('quantidade de perda de produção', () => {
  it('lê latas inteiras a partir de 1 na fermentação e no forno', () => {
    expect(parseQuantidade('fermentacao', '12')).toBe(12);
    expect(parseQuantidade('forno', '1')).toBe(1);
    expect(parseQuantidade('fermentacao', '12,5')).toBeNull();
    expect(parseQuantidade('fermentacao', '0')).toBeNull();
    expect(parseQuantidade('fermentacao', '1.5')).toBeNull();
    expect(parseQuantidade('forno', '-3')).toBeNull();
    expect(parseQuantidade('forno', '')).toBeNull();
  });

  it('lê kg positivo com até três casas decimais na embalagem', () => {
    expect(parseQuantidade('embalagem', '12,5')).toBe(12.5);
    expect(parseQuantidade('embalagem', '12,50')).toBe(12.5);
    expect(parseQuantidade('embalagem', '12')).toBe(12);
    expect(parseQuantidade('embalagem', '0,125')).toBe(0.125);
    expect(parseQuantidade('embalagem', '12.5')).toBe(12.5);
    expect(parseQuantidade('embalagem', '12,3456')).toBeNull();
    expect(parseQuantidade('embalagem', '0')).toBeNull();
    expect(parseQuantidade('embalagem', '0,000')).toBeNull();
    expect(parseQuantidade('embalagem', '-1')).toBeNull();
    expect(parseQuantidade('embalagem', '')).toBeNull();
  });

  it('formata quantidade com sufixo LT ou kg conforme a etapa', () => {
    expect(formatarQuantidade('forno', 12)).toBe('12 LT');
    expect(formatarQuantidade('fermentacao', 12)).toBe('12 LT');
    expect(formatarQuantidade('embalagem', 12)).toBe('12 kg');
    expect(formatarQuantidade('embalagem', 12.5)).toBe('12,5 kg');
    expect(formatarQuantidade('embalagem', 12.125)).toBe('12,125 kg');
  });

  it('gera o texto do campo sem unidade e compatível com nova leitura', () => {
    expect(textoCampoQuantidade('embalagem', 12.5)).toBe('12,5');
    expect(textoCampoQuantidade('embalagem', 12)).toBe('12');
    expect(textoCampoQuantidade('forno', 12)).toBe('12');
    expect(textoCampoQuantidade('fermentacao', 12)).toBe('12');
    expect(
      parseQuantidade('embalagem', textoCampoQuantidade('embalagem', 1200.5)),
    ).toBe(1200.5);
    expect(
      parseQuantidade('forno', textoCampoQuantidade('forno', 1200)),
    ).toBe(1200);
  });
});
