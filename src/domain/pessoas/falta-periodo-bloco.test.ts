import { describe, expect, it } from 'vitest';
import { FaltaPeriodoBloco, type FaltaDiaBloco } from './falta-periodo-bloco';

describe('FaltaPeriodoBloco', () => {
  const blocos = new FaltaPeriodoBloco();

  it('junta dias úteis seguidos com a mesma medida num período', () => {
    const resultado = blocos.montar([
      dia('c', '2026-11-05', 'advertencia'),
      dia('a', '2026-11-03', 'advertencia'),
      dia('b', '2026-11-04', 'advertencia'),
    ]);

    expect(resultado).toEqual([
      {
        chave: 'a:b:c',
        rotulo: '03–05/11/2026',
        dias: [
          dia('a', '2026-11-03', 'advertencia'),
          dia('b', '2026-11-04', 'advertencia'),
          dia('c', '2026-11-05', 'advertencia'),
        ],
      },
    ]);
  });

  it('atravessa o domingo e separa quando falta um dia útil', () => {
    const resultado = blocos.montar([
      dia('sab', '2026-11-07', 'suspensao'),
      dia('seg', '2026-11-09', 'suspensao'),
      dia('ter', '2026-11-03', 'suspensao'),
      dia('qui', '2026-11-05', 'suspensao'),
    ]);

    expect(resultado.map((bloco) => bloco.rotulo)).toEqual(['07–09/11/2026', '05/11/2026', '03/11/2026']);
  });

  it('separa o período quando a medida muda', () => {
    const resultado = blocos.montar([
      dia('a', '2026-11-03', 'advertencia'),
      dia('b', '2026-11-04', 'suspensao'),
    ]);

    expect(resultado.map((bloco) => bloco.chave)).toEqual(['b', 'a']);
  });

  it('mostra o ano nas duas pontas quando o período cruza o ano', () => {
    const resultado = blocos.montar([
      dia('a', '2026-12-31', 'advertencia'),
      dia('b', '2027-01-01', 'advertencia'),
      dia('c', '2027-01-02', 'advertencia'),
    ]);

    expect(resultado[0]?.rotulo).toBe('31/12/2026–02/01/2027');
  });
});

function dia(id: string, data: string, medida: string): FaltaDiaBloco {
  return {
    id,
    data,
    classificacao: 'injustificada',
    medida,
    justificativa: null,
    temAnexo: false,
  };
}
