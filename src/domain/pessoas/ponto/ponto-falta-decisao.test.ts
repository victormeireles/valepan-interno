import { describe, expect, it } from 'vitest';
import { PontoFaltaDecisao, type AvaliacaoParaDecidir } from './ponto-falta-decisao';

function pessoa(colaboradorId: string, parcial: Partial<AvaliacaoParaDecidir> = {}): AvaliacaoParaDecidir {
  return { colaboradorId, data: '2026-12-16', bateu: true, lancada: false, jaBatiaPonto: true, ...parcial };
}

function decisoes(itens: AvaliacaoParaDecidir[]) {
  return new PontoFaltaDecisao().decidir(itens).map(({ decisao }) => decisao);
}

describe('PontoFaltaDecisao', () => {
  it('lança quem não bateu quando o resto da equipe veio', () => {
    expect(decisoes([pessoa('a', { bateu: false }), pessoa('b'), pessoa('c')])).toEqual(['lancar', 'nada', 'nada']);
  });

  it('não lança de novo quem já tem falta', () => {
    expect(decisoes([pessoa('a', { bateu: false, lancada: true }), pessoa('b'), pessoa('c')])[0]).toBe('nada');
  });

  it('pede conferência quando mais de um terço não entrou', () => {
    const feriado = [pessoa('a', { bateu: false }), pessoa('b', { bateu: false }), pessoa('c')];
    expect(decisoes(feriado)).toEqual(['conferir', 'conferir', 'nada']);
  });

  it('pede conferência de quem nunca bateu ponto, sem contar na ausência coletiva', () => {
    const semCadastro = { bateu: false, jaBatiaPonto: false };
    expect(
      decisoes([pessoa('a', semCadastro), pessoa('b', semCadastro), pessoa('c', { bateu: false }), pessoa('d'), pessoa('e')]),
    ).toEqual(['conferir', 'conferir', 'lancar', 'nada', 'nada']);
  });
});
