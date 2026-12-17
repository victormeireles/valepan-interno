import { describe, expect, it } from 'vitest';
import { FaltaContagem } from './falta-contagem';

describe('FaltaContagem', () => {
  const contagem = new FaltaContagem();

  it('suspensão não é falta', () => {
    expect(contagem.conta('suspensao')).toBe(false);
    for (const classificacao of ['pendente', 'justificada', 'injustificada']) {
      expect(contagem.conta(classificacao)).toBe(true);
    }
  });

  it('só conta os dias suspensos quando o filtro pede suspensões', () => {
    expect(contagem.contaNoFiltro('suspensao', '')).toBe(false);
    expect(contagem.contaNoFiltro('suspensao', 'suspensao')).toBe(true);
    expect(contagem.contaNoFiltro('injustificada', '')).toBe(true);
  });
});
