import { describe, expect, it } from 'vitest';
import type { LinhaRendimento } from './evolucao-tipos';
import { extrairFuros } from './furo-rendimento';

function linha(parcial: Partial<LinhaRendimento>): LinhaRendimento {
  return {
    chave: 'a',
    ordemId: 'op',
    dataOrigem: '2026-12-01',
    ordemRotulo: '#1',
    familiaOuSku: 'Francês',
    boleado: 10,
    assado: 10,
    embalado: 10,
    aguardandoForno: 0,
    aguardandoEmbalagem: 0,
    descarte: 0,
    semConciliacao: 0,
    idadeSaldoDias: null,
    divergencia: false,
    fora: null,
    lancamentos: [],
    medidas: {
      boleado: { lt: 1, cx: 1, un: 10 },
      assado: { lt: 1, cx: 1, un: 10 },
      embalado: { lt: 1, cx: 1, un: 10 },
    },
    ...parcial,
  };
}

describe('furos do rendimento', () => {
  it('ignora ordem em processo e ordem que fecha', () => {
    const furos = extrairFuros([
      linha({ chave: 'aberta', aguardandoForno: 8, idadeSaldoDias: 1 }),
      linha({ chave: 'fecha' }),
      linha({ chave: 'divergente', divergencia: true }),
    ]);
    expect(furos.map((furo) => furo.chave)).toEqual(['divergente']);
  });

  it('guarda o furo sem os lançamentos', () => {
    const furos = extrairFuros([
      linha({
        chave: 'furo',
        ordemRotulo: '#26',
        familiaOuSku: 'Mini Brioche',
        assado: 0,
        semConciliacao: 320,
        idadeSaldoDias: 10,
        lancamentos: [{ etapa: 'Boleado', quando: '01/12', detalhe: '', medidas: { lt: 1, cx: 1, un: 1 } }],
      }),
      linha({
        chave: 'solta',
        ordemId: null,
        ordemRotulo: 'Sem ordem',
        boleado: null,
        assado: null,
        embalado: 10,
        divergencia: true,
      }),
    ]);
    expect(furos.map((furo) => furo.chave)).toEqual(['furo', 'solta']);
    expect(furos[0]).toMatchObject({ ordem: '#26', idadeDias: 10, semOrdem: false });
    expect(furos[0]).not.toHaveProperty('lancamentos');
    expect(furos[1].semOrdem).toBe(true);
  });
});
