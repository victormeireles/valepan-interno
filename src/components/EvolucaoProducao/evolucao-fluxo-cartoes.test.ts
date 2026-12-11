import { describe, expect, it } from 'vitest';
import type { VolumeDasOrdens } from '@/domain/evolucao-producao/evolucao-tipos';
import { lerFluxoCartoes } from './evolucao-fluxo-cartoes';

const ZERADO = { lt: 0, cx: 0, un: 0 };

function volume(parcial: Partial<VolumeDasOrdens> = {}): VolumeDasOrdens {
  return {
    pedido: { lt: 100, cx: 20, un: 1000 },
    boleado: { lt: 80, cx: 16, un: 800 },
    assado: { lt: 70, cx: 14, un: 700 },
    embalado: { lt: 60, cx: 12, un: 600 },
    ordens: 2,
    abertas: 1,
    ...parcial,
  };
}

describe('lerFluxoCartoes', () => {
  const anterior = volume({
    pedido: { lt: 50, cx: 10, un: 500 },
    boleado: { lt: 40, cx: 8, un: 400 },
    assado: { lt: 40, cx: 8, un: 400 },
    embalado: { lt: 20, cx: 4, un: 200 },
  });
  const cartoes = lerFluxoCartoes(volume(), anterior, 'lt', 'total', 10, 10);

  it('mostra a OP do período e a variação contra o período anterior', () => {
    expect(cartoes[0]).toMatchObject({
      rotulo: 'OP',
      numero: '100',
      sigla: 'LT',
      perda: null,
      falta: null,
      variacao: { tipo: 'delta', positiva: true, texto: '+100% · +50 LT' },
      abertas: '1 ordem em aberto ainda em boleamento, fora desta conta.',
    });
  });

  it('mostra a perda de cada etapa, no complemento do que foi realizado', () => {
    expect(cartoes[1]).toMatchObject({ rotulo: 'Boleados', numero: '80', perda: 'OP não produzida: 20%', falta: 'falta 20 LT' });
    expect(cartoes[2]).toMatchObject({ rotulo: 'Assados', numero: '70', perda: 'Perda forno: 12,5%', falta: null });
    expect(cartoes[3]).toMatchObject({ rotulo: 'Embalados', numero: '60', perda: 'Perda embalagem: 14,3%', falta: null });
  });

  it('omite a passagem quando a etapa anterior está zerada', () => {
    const semBase = lerFluxoCartoes(volume({ pedido: ZERADO, boleado: ZERADO, abertas: 0 }), volume({ pedido: ZERADO }), 'lt', 'total', 10, 10);
    expect(semBase[0].variacao).toEqual({ tipo: 'sem-base', texto: 'Variação sem base' });
    expect(semBase[0].abertas).toBeNull();
    expect(semBase[1].perda).toBeNull();
    expect(semBase[1].falta).toBeNull();
  });

  it('divide pelo número de dias de cada período e mantém o percentual da etapa', () => {
    const media = lerFluxoCartoes(volume(), anterior, 'lt', 'media', 10, 5);
    expect(media[0]).toMatchObject({ numero: '10', sigla: 'LT/dia', variacao: { texto: '+0% · +0 LT/dia' } });
    expect(media[1]).toMatchObject({ numero: '8', perda: 'OP não produzida: 20%', falta: 'falta 2 LT/dia' });
  });
});
