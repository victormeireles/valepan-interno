import { describe, expect, it } from 'vitest';
import { rotuloLoteEstoque } from './rotulo-lote-estoque';

describe('rotuloLoteEstoque', () => {
  it('mostra número e data em pt-BR', () => {
    expect(rotuloLoteEstoque(159, '2026-06-08')).toBe(
      'Lote 159 · 08/06/2026',
    );
  });
});
