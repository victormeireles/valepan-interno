import { describe, expect, it } from 'vitest';
import { AssadeiraOpSaldoCalculator } from './assadeira-op-saldo-calculator';
import { AssadeirasLocalizacaoBuilder } from './assadeiras-localizacao-builder';
import type { AssadeiraOp, AssadeiraTipo } from './assadeiras-localizacao-types';

const AGORA = Date.parse('2026-12-17T18:00:00Z');
const calculator = new AssadeiraOpSaldoCalculator({
  fornoHoras: 8,
  embalagemHoras: 16,
  fermentacaoMin: 180,
  resfriamentoMin: 60,
});

function lote(horasAtras: number, assadeiras: number) {
  return { produzidoEm: new Date(AGORA - horasAtras * 3_600_000).toISOString(), assadeiras };
}

function op(parcial: Partial<AssadeiraOp> = {}): AssadeiraOp {
  return {
    id: 'op-1',
    assadeiraId: 'a1',
    produtoNome: 'HB Brioche 65g',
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

const tipo: AssadeiraTipo = { id: 'a1', nome: '65g', corHex: null, quantidade: 100, ativo: true };

describe('AssadeiraOpSaldoCalculator', () => {
  it('separa o que não assou do que assou e não embalou', () => {
    const saldo = calculator.calcular(
      op({ fermentacao: [lote(4, 60), lote(2, 40)], forno: [lote(1, 70)], embaladas: 20 }),
      AGORA,
    );
    expect(saldo).toEqual({
      aguardandoForno: 30,
      prontasParaAssar: 0,
      aguardandoEmbalagem: 50,
      prontasParaEmbalar: 50,
      fornoSemBaixa: 0,
      embalagemSemBaixa: 0,
    });
  });

  it('conta como prontas só as que cumpriram fermentação ou resfriamento', () => {
    const saldo = calculator.calcular(
      op({
        fermentacao: [lote(5, 40), lote(3, 10), lote(1, 25)],
        forno: [lote(2, 12), lote(0.5, 8)],
      }),
      AGORA,
    );
    expect(saldo).toMatchObject({
      aguardandoForno: 55,
      prontasParaAssar: 30,
      aguardandoEmbalagem: 20,
      prontasParaEmbalar: 12,
    });
  });

  it('libera o resto quando a etapa é finalizada', () => {
    const saldo = calculator.calcular(
      op({
        fermentacao: [lote(4, 60)],
        forno: [lote(2, 50)],
        embaladas: 45,
        fornoFinalizada: true,
        embalagemFinalizada: true,
      }),
      AGORA,
    );
    expect(saldo.aguardandoForno).toBe(0);
    expect(saldo.aguardandoEmbalagem).toBe(0);
  });

  it('não prende no forno o que já foi embalado sem lançamento de forno', () => {
    const saldo = calculator.calcular(op({ fermentacao: [lote(10, 5)], embaladas: 6 }), AGORA);
    expect(saldo.aguardandoForno).toBe(0);
  });

  it('trata lote velho como lançamento esquecido', () => {
    const saldo = calculator.calcular(
      op({ fermentacao: [lote(20, 30), lote(9, 10)], forno: [lote(17, 20)] }),
      AGORA,
    );
    expect(saldo).toEqual({
      aguardandoForno: 0,
      prontasParaAssar: 0,
      aguardandoEmbalagem: 0,
      prontasParaEmbalar: 0,
      fornoSemBaixa: 20,
      embalagemSemBaixa: 20,
    });
  });

  it('desocupa após o resfriamento quando a categoria não lança embalagem', () => {
    const saldo = calculator.calcular(
      op({ lancaEmbalagem: false, forno: [lote(3, 32), lote(0.5, 8)] }),
      AGORA,
    );
    expect(saldo.aguardandoEmbalagem).toBe(8);
    expect(saldo.embalagemSemBaixa).toBe(0);
  });
});

describe('AssadeirasLocalizacaoBuilder', () => {
  const builder = new AssadeirasLocalizacaoBuilder(calculator);

  it('soma as OPs do tipo e calcula as livres', () => {
    const { linhas } = builder.build(
      [tipo, { ...tipo, id: 'a2', nome: 'Hot' }],
      [
        op({ fermentacao: [lote(1, 10)] }),
        op({ id: 'op-2', fermentacao: [lote(3, 30)], forno: [lote(1, 30)] }),
      ],
      AGORA,
    );
    expect(linhas[0]).toMatchObject({
      aguardandoForno: 10,
      prontasParaAssar: 0,
      aguardandoEmbalagem: 30,
      prontasParaEmbalar: 30,
      livres: 60,
      excedente: 0,
    });
    expect(linhas[0].ops.map((item) => item.ordemId)).toEqual(['op-2', 'op-1']);
    expect(linhas[1]).toMatchObject({ livres: 100, ops: [] });
  });

  it('mostra o excedente quando o uso passa do cadastro', () => {
    const { linhas } = builder.build([tipo], [op({ fermentacao: [lote(1, 130)] })], AGORA);
    expect(linhas[0]).toMatchObject({ livres: 0, excedente: 30 });
  });

  it('esconde tipo inativo sem uso e lista os lançamentos esquecidos', () => {
    const { linhas, semBaixa } = builder.build(
      [{ ...tipo, ativo: false }],
      [op({ fermentacao: [lote(40, 12)] })],
      AGORA,
    );
    expect(linhas).toEqual([]);
    expect(semBaixa).toMatchObject([{ etapa: 'forno', quantidade: 12, assadeiraNome: '65g' }]);
  });
});
