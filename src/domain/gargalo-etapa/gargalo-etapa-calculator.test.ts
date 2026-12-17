import { describe, expect, it } from 'vitest';
import type { AssadeiraOp } from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { GargaloEtapaCalculator } from './gargalo-etapa-calculator';

const AGORA = Date.parse('2026-12-17T15:00:00.000Z');
const FORNO = { prontoMin: 180, maximoHoras: 6 };
const EMBALAGEM = { prontoMin: 60, maximoHoras: 12 };

const calculator = new GargaloEtapaCalculator();

function haHoras(horas: number, assadeiras: number) {
  return { produzidoEm: new Date(AGORA - horas * 3_600_000).toISOString(), assadeiras };
}

function op(parcial: Partial<AssadeiraOp>): AssadeiraOp {
  return {
    id: 'op-1',
    assadeiraId: 'ass-1',
    produtoNome: 'Brioche',
    observacao: '',
    dataProducao: '2026-12-17',
    fornoFinalizada: false,
    embalagemFinalizada: false,
    lancaEmbalagem: true,
    fermentacao: [],
    forno: [],
    embaladas: 0,
    ...parcial,
  };
}

describe('GargaloEtapaCalculator', () => {
  it('separa no forno as latas que já cumpriram a fermentação', () => {
    const ops = [op({ fermentacao: [haHoras(4, 30), haHoras(1, 20)] })];
    expect(calculator.calcular('forno', ops, FORNO, AGORA)).toEqual({
      etapa: 'forno',
      esperandoLt: 50,
      prontasLt: 30,
      prazos: FORNO,
    });
  });

  it('conta como pronta a lata que completa o tempo exatamente agora', () => {
    const ops = [op({ forno: [haHoras(1, 10)] })];
    expect(calculator.calcular('embalagem', ops, EMBALAGEM, AGORA).prontasLt).toBe(10);
  });

  it('baixa primeiro o lote mais antigo, inclusive o de fora da janela', () => {
    const ops = [op({ forno: [haHoras(13, 40), haHoras(5, 30), haHoras(0.5, 20)], embaladas: 50 })];
    const resumo = calculator.calcular('embalagem', ops, EMBALAGEM, AGORA);
    expect(resumo.esperandoLt).toBe(40);
    expect(resumo.prontasLt).toBe(20);
  });

  it('ignora a sobra de lote mais velho que o tempo máximo', () => {
    const ops = [op({ fermentacao: [haHoras(7, 40), haHoras(2, 10)] })];
    expect(calculator.calcular('forno', ops, FORNO, AGORA).esperandoLt).toBe(10);
  });

  it('usa a embalagem como prova de que assou quando falta lançar o forno', () => {
    const ops = [op({ fermentacao: [haHoras(4, 30)], embaladas: 30 })];
    expect(calculator.calcular('forno', ops, FORNO, AGORA).esperandoLt).toBe(0);
  });

  it('ignora OP fechada e categoria que não lança embalagem', () => {
    const fermentacao = [haHoras(4, 30)];
    const forno = [haHoras(4, 30)];
    const semForno = [
      op({ fermentacao, fornoFinalizada: true }),
      op({ fermentacao, embalagemFinalizada: true }),
      op({ fermentacao, lancaEmbalagem: false }),
    ];
    const semEmbalagem = [
      op({ forno, embalagemFinalizada: true }),
      op({ forno, lancaEmbalagem: false }),
    ];
    expect(calculator.calcular('forno', semForno, FORNO, AGORA).esperandoLt).toBe(0);
    expect(calculator.calcular('embalagem', semEmbalagem, EMBALAGEM, AGORA).esperandoLt).toBe(0);
  });

  it('mantém na embalagem a OP que só fechou o forno', () => {
    const ops = [op({ forno: [haHoras(2, 30)], fornoFinalizada: true })];
    expect(calculator.calcular('embalagem', ops, EMBALAGEM, AGORA).esperandoLt).toBe(30);
  });
});
