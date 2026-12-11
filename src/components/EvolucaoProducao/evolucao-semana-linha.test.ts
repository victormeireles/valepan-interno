import { describe, expect, it } from 'vitest';
import type { PontoDia } from '@/domain/evolucao-producao/evolucao-tipos';
import { lerLinhaSemana } from './evolucao-semana-linha';

const DIA: PontoDia = {
  data: '2026-12-02',
  rotulo: '02/12',
  parcial: false,
  futuro: false,
  boleado: { lt: 3336, cx: 0, un: 0 },
  assado: { lt: 3346, cx: 0, un: 0 },
  embalado: { lt: 3010, cx: 0, un: 0 },
};

describe('lerLinhaSemana', () => {
  it('separa o lançado do dia da ordem que não foi produzida', () => {
    const linha = lerLinhaSemana(
      DIA,
      { pedido: { lt: 3406, cx: 0, un: 0 }, boleado: { lt: 3336, cx: 0, un: 0 }, ordens: 1, abertas: 0 },
      'lt',
    );
    expect(linha.nome).toBe('qua');
    expect(linha.boleados).toBe('3.336');
    expect(linha.pedido).toBe('3.406 LT');
    expect(linha.pct).toBe('2,1%');
    expect(linha.falta).toBe('70 LT');
    expect(linha.naoProduzida).toBe('2,1% · falta 70 LT');
    expect(linha.alerta).toBe(true);
  });

  it('marca o dia aberto sem pedido parcial', () => {
    const linha = lerLinhaSemana(DIA, { pedido: { lt: 100, cx: 0, un: 0 }, boleado: { lt: 0, cx: 0, un: 0 }, ordens: 0, abertas: 1 }, 'lt');
    expect(linha.pedido).toBe('—');
    expect(linha.pct).toBe('');
    expect(linha.naoProduzida).toBe('Em aberto');
  });
});
