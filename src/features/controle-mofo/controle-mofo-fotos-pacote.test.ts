import { describe, expect, it } from 'vitest';
import { fotosVisiveisDoPacote, indiceFotoPacote } from './controle-mofo-fotos-pacote';

describe('fotos do pacote no histórico', () => {
  it('omite foto que não foi enviada', () => {
    expect(fotosVisiveisDoPacote({ fotoLancamentoPath: null, fotoMofoPath: null }, {})).toEqual([]);
  });

  it('traz a foto do cadastro e a da não conformidade', () => {
    expect(
      fotosVisiveisDoPacote(
        { fotoLancamentoPath: 'cadastro.jpg', fotoMofoPath: 'mofo.jpg' },
        { 'cadastro.jpg': 'https://cdn/cadastro', 'mofo.jpg': 'https://cdn/mofo' },
      ),
    ).toEqual([
      {
        path: 'cadastro.jpg',
        rotulo: 'Foto do cadastro',
        rotuloCurto: 'Cadastro',
        url: 'https://cdn/cadastro',
      },
      {
        path: 'mofo.jpg',
        rotulo: 'Foto da não conformidade',
        rotuloCurto: 'Não conformidade',
        url: 'https://cdn/mofo',
      },
    ]);
  });

  it('mantém a foto quando a url assinada falta', () => {
    expect(fotosVisiveisDoPacote({ fotoLancamentoPath: 'cadastro.jpg', fotoMofoPath: null }, {})).toEqual([
      {
        path: 'cadastro.jpg',
        rotulo: 'Foto do cadastro',
        rotuloCurto: 'Cadastro',
        url: null,
      },
    ]);
  });
});

describe('indice da foto ampliada', () => {
  it('circula entre as fotos do pacote', () => {
    expect(indiceFotoPacote(0, 2, -1)).toBe(1);
    expect(indiceFotoPacote(1, 2, 1)).toBe(0);
    expect(indiceFotoPacote(0, 0, 1)).toBe(0);
  });
});
