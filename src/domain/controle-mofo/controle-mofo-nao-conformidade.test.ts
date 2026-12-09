import { describe, expect, it } from 'vitest';
import { ControleMofoNaoConformidade } from './controle-mofo-nao-conformidade';

describe('ControleMofoNaoConformidade', () => {
  const regra = new ControleMofoNaoConformidade();

  it('exige o tipo e, no mofo, o lugar', () => {
    expect(() => regra.interpretar('', null)).toThrow('Escolha o tipo de não conformidade.');
    expect(() => regra.interpretar('mofo', null)).toThrow('Marque onde mofou.');
    expect(regra.interpretar('mofo', 'dentro')).toEqual({ tipo: 'mofo', local: 'dentro' });
  });

  it('aceita aspecto visual e outro sem lugar', () => {
    expect(regra.interpretar('aspecto_visual', null)).toEqual({
      tipo: 'aspecto_visual',
      local: null,
    });
    expect(regra.interpretar('outro', '')).toEqual({ tipo: 'outro', local: null });
  });

  it('lê mofo antigo sem lugar marcado', () => {
    expect(regra.ler('mofo', null)).toEqual({ tipo: 'mofo', local: null });
    expect(regra.ler(null, null)).toEqual({ tipo: null, local: null });
  });

  it('recusa lugar fora do mofo', () => {
    expect(() => regra.interpretar('outro', 'em_cima')).toThrow(
      'Local só vale quando o tipo é mofo.',
    );
  });
});
