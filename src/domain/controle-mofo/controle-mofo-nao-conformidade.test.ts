import { describe, expect, it } from 'vitest';
import { ControleMofoNaoConformidade } from './controle-mofo-nao-conformidade';

describe('ControleMofoNaoConformidade', () => {
  const regra = new ControleMofoNaoConformidade();

  it('exige o tipo e, no mofo, ao menos um lugar', () => {
    expect(() => regra.interpretar('', [])).toThrow('Escolha o tipo de não conformidade.');
    expect(() => regra.interpretar('mofo', [])).toThrow('Marque onde mofou.');
    expect(regra.interpretar('mofo', ['dentro'])).toEqual({ tipo: 'mofo', locais: ['dentro'] });
  });

  it('guarda vários lugares na ordem fixa, sem repetir', () => {
    expect(regra.interpretar('mofo', ['dentro', 'em_cima', 'em_cima'])).toEqual({
      tipo: 'mofo',
      locais: ['em_cima', 'dentro'],
    });
  });

  it('aceita aspecto visual e outro sem lugar', () => {
    expect(regra.interpretar('aspecto_visual', [])).toEqual({
      tipo: 'aspecto_visual',
      locais: [],
    });
    expect(regra.interpretar('outro', [])).toEqual({ tipo: 'outro', locais: [] });
  });

  it('lê mofo antigo sem lugar marcado', () => {
    expect(regra.ler('mofo', null)).toEqual({ tipo: 'mofo', locais: [] });
    expect(regra.ler(null, null)).toEqual({ tipo: null, locais: [] });
  });

  it('recusa lugar fora do mofo', () => {
    expect(() => regra.interpretar('outro', ['em_cima'])).toThrow(
      'Local só vale quando o tipo é mofo.',
    );
  });
});
