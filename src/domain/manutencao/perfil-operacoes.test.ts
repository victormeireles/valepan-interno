import { describe, expect, it } from 'vitest';
import { PerfilOperacoes } from './perfil-operacoes';

describe('PerfilOperacoes', () => {
  const perfil = new PerfilOperacoes();

  it('libera todos os setores para o perfil Operações', () => {
    expect(perfil.liberaTodosSetores(['Estoque', 'Operações'])).toBe(true);
  });

  it('não confunde o perfil com um tablet nem com um nome parecido', () => {
    expect(perfil.liberaTodosSetores(['Tablet Forno', 'Operacao'])).toBe(false);
    expect(perfil.liberaTodosSetores([])).toBe(false);
  });
});
