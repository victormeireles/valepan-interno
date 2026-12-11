import { describe, expect, it } from 'vitest';
import { DescarteAtribuicao } from './descarte-atribuicao';
import type { OrdemContexto } from './evolucao-tipos';

function ordem(id: string, produtoId = 'p1'): OrdemContexto {
  return {
    id,
    data: '2026-12-09',
    produtoId,
    familiaId: null,
    produtoNome: 'Tradicional',
    familiaNome: 'Hambúrguer',
    rotulo: id,
    fator: { unidades: 240, assadeiras: 10, caixas: 5, pacotes: 0 },
    fermentacaoFinalizada: true,
    fornoFinalizada: true,
  };
}

describe('DescarteAtribuicao', () => {
  const atribuicao = new DescarteAtribuicao();

  it('converte latas pelo fator da única ordem do dia e do produto', () => {
    const resultado = atribuicao.atribuir(
      [{ etapa: 'forno', data: '2026-12-09', produtoId: 'p1', quantidade: 2 }],
      [ordem('op')],
    );
    expect(resultado.fornoPorOrdem.get('op')).toBe(48);
    expect(resultado.latasSemOrdem).toBe(0);
  });

  it('não reparte descarte entre duas ordens nem transforma quilo em pão', () => {
    const resultado = atribuicao.atribuir(
      [
        { etapa: 'forno', data: '2026-12-09', produtoId: 'p1', quantidade: 2 },
        { etapa: 'embalagem', data: '2026-12-09', produtoId: null, quantidade: 1.5 },
      ],
      [ordem('a'), ordem('b')],
    );
    expect(resultado.fornoPorOrdem.size).toBe(0);
    expect(resultado.latasSemOrdem).toBe(2);
    expect(resultado.kgSemOrdem).toBe(1.5);
  });
});
