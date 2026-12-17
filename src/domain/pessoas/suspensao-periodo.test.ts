import { describe, expect, it } from 'vitest';
import { SuspensaoPeriodo } from './suspensao-periodo';

const periodo = new SuspensaoPeriodo();

describe('SuspensaoPeriodo', () => {
  it('falta no dia 1 com dois dias suspende os dois dias seguintes', () => {
    const pedido = periodo.ler({ dias: '2', inicio: '' }, '2026-12-01');
    expect(pedido).toEqual({ dias: 2, inicio: '2026-12-02' });
    expect(periodo.datas(pedido!)).toEqual(['2026-12-02', '2026-12-03']);
    expect(periodo.resumo(pedido!)).toBe('Suspensão de 02/12 a 03/12. Volta em 04/12.');
  });

  it('pula o fim de semana', () => {
    const pedido = periodo.ler({ dias: '2', inicio: '' }, '2026-12-10')!;
    expect(periodo.datas(pedido)).toEqual(['2026-12-11', '2026-12-14']);
    expect(periodo.datas({ dias: 1, inicio: '2026-12-12' })).toEqual(['2026-12-14']);
  });

  it('aceita começar depois do dia seguinte, mas nunca no dia da falta', () => {
    expect(periodo.ler({ dias: '1', inicio: '2026-12-14' }, '2026-12-10')?.inicio).toBe('2026-12-14');
    expect(() => periodo.ler({ dias: '1', inicio: '2026-12-10' }, '2026-12-10')).toThrow('depois da falta');
  });

  it('sem falta de origem, exige o início', () => {
    expect(periodo.lerAvulsa({ dias: '2', inicio: '2026-11-27' })).toEqual({ dias: 2, inicio: '2026-11-27' });
    expect(periodo.lerAvulsa({ dias: '', inicio: '2026-11-27' })).toBeNull();
    expect(() => periodo.lerAvulsa({ dias: '2', inicio: '' })).toThrow('Informe o início');
  });

  it('recusa fração, zero e mais de 30 dias', () => {
    for (const dias of ['1.5', '0', '31', 'dois']) {
      expect(() => periodo.ler({ dias, inicio: '' }, '2026-12-10')).toThrow('de 1 a 30');
    }
    expect(periodo.ler({ dias: '', inicio: '' }, '2026-12-10')).toBeNull();
  });
});
