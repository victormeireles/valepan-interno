import { describe, expect, it } from 'vitest';
import { FaltaPeriodoMarca, type DiaComMedida } from './falta-periodo-marca';

describe('FaltaPeriodoMarca', () => {
  const marcas = new FaltaPeriodoMarca();

  it('mantém o período quando a medida é a mesma', () => {
    expect(marcas.listar([
      dia('2026-11-03', 'advertencia'),
      dia('2026-11-04', 'advertencia'),
      dia('2026-11-07', null),
    ])).toEqual([
      { rotulo: '03–04/11', marca: 'advertencia' },
      { rotulo: '07/11', marca: 'nenhuma' },
    ]);
  });

  it('separa o período quando a medida muda no meio', () => {
    expect(marcas.listar([
      dia('2026-11-03', 'advertencia'),
      dia('2026-11-04', 'suspensao'),
    ])).toEqual([
      { rotulo: '03/11', marca: 'advertencia' },
      { rotulo: '04/11', marca: 'suspensao' },
    ]);
  });

  it('marca a falta justificada e separa da sem medida', () => {
    expect(marcas.listar([
      { data: '2026-11-03', medida: null, classificacao: 'justificada' },
      { data: '2026-11-04', medida: null, classificacao: 'justificada' },
      { data: '2026-11-06', medida: null, classificacao: 'injustificada' },
    ])).toEqual([
      { rotulo: '03–04/11', marca: 'justificada' },
      { rotulo: '06/11', marca: 'nenhuma' },
    ]);
  });

  it('trata o dia de suspensão sem medida como suspensão', () => {
    expect(marcas.listar([
      { data: '2026-11-12', medida: null, classificacao: 'suspensao' },
    ])).toEqual([{ rotulo: '12/11', marca: 'suspensao' }]);
  });

  it('fica com a medida mais grave quando o mesmo dia repete', () => {
    expect(marcas.listar([
      dia('2026-11-12', null),
      dia('2026-11-12', 'advertencia'),
      dia('2026-11-12', 'justa_causa'),
    ])).toEqual([{ rotulo: '12/11', marca: 'justa_causa' }]);
  });
});

function dia(data: string, medida: string | null): DiaComMedida {
  return { data, medida, classificacao: 'injustificada' };
}
