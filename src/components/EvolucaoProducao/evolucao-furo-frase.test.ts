import { describe, expect, it } from 'vitest';
import type { FuroRendimento } from '@/domain/evolucao-producao/furo-rendimento';
import { fraseFuro, ordenarFuros } from './evolucao-furo-frase';

function furo(parcial: Partial<FuroRendimento>): FuroRendimento {
  return {
    chave: 'a',
    data: '2026-12-10',
    ordem: '#17',
    familia: 'Brioche',
    boleadoPaes: 3180,
    assadoPaes: 0,
    embaladoPaes: 3820,
    semConciliacaoPaes: 3180,
    idadeDias: 1,
    semOrdem: false,
    fora: null,
    medidas: {
      boleado: { lt: 318, cx: 40, un: 3180 },
      assado: { lt: 0, cx: 0, un: 0 },
      embalado: { lt: 382, cx: 48, un: 3820 },
    },
    ...parcial,
  };
}

describe('frase do furo', () => {
  it('resume a ordem na unidade escolhida', () => {
    expect(fraseFuro(furo({}), 'lt')).toBe('Boleou 318, assou 0, embalou 382 LT. Há 1 dia.');
    expect(fraseFuro(furo({ idadeDias: 10, ordem: '#26' }), 'cx')).toBe(
      'Boleou 40, assou 0, embalou 48 CX. Há 10 dias.',
    );
  });

  it('resume embalagem sem ordem', () => {
    const solta = furo({
      semOrdem: true,
      ordem: 'Sem ordem',
      boleadoPaes: null,
      assadoPaes: null,
      embaladoPaes: 10,
      semConciliacaoPaes: 0,
      idadeDias: null,
      fora: 'fora da comparação: 3 PCT',
      medidas: {
        boleado: { lt: 0, cx: 0, un: 0 },
        assado: { lt: 0, cx: 0, un: 0 },
        embalado: { lt: 0, cx: 10, un: 10 },
      },
    });
    expect(fraseFuro(solta, 'cx')).toBe('Embalou 10 CX sem ordem. Fora da comparação: 3 PCT.');
  });

  it('ordena pelo tamanho do furo e, no empate, pela idade', () => {
    const menor = furo({ chave: 'menor', semConciliacaoPaes: 100, idadeDias: 20, medidas: medidas(10) });
    const maiorNova = furo({ chave: 'nova', idadeDias: 1 });
    const maiorVelha = furo({ chave: 'velha', idadeDias: 9 });
    expect(ordenarFuros([menor, maiorNova, maiorVelha], 'lt').map((item) => item.chave)).toEqual([
      'velha',
      'nova',
      'menor',
    ]);
  });
});

function medidas(lt: number): FuroRendimento['medidas'] {
  return {
    boleado: { lt, cx: 1, un: lt * 10 },
    assado: { lt: 0, cx: 0, un: 0 },
    embalado: { lt: 0, cx: 0, un: 0 },
  };
}
