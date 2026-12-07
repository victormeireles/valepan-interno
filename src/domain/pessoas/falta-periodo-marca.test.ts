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
      { rotulo: '03–04/11', marca: 'advertencia', anexo: false },
      { rotulo: '07/11', marca: 'nenhuma', anexo: false },
    ]);
  });

  it('separa o período quando a medida muda no meio', () => {
    expect(marcas.listar([
      dia('2026-11-03', 'advertencia'),
      dia('2026-11-04', 'suspensao'),
    ])).toEqual([
      { rotulo: '03/11', marca: 'advertencia', anexo: false },
      { rotulo: '04/11', marca: 'suspensao', anexo: false },
    ]);
  });

  it('marca a falta justificada e separa da sem medida', () => {
    expect(marcas.listar([
      { data: '2026-11-03', medida: null, classificacao: 'justificada' },
      { data: '2026-11-04', medida: null, classificacao: 'justificada' },
      { data: '2026-11-06', medida: null, classificacao: 'injustificada' },
    ])).toEqual([
      { rotulo: '03–04/11', marca: 'justificada', anexo: false },
      { rotulo: '06/11', marca: 'nenhuma', anexo: false },
    ]);
  });

  it('trata o dia de suspensão sem medida como suspensão', () => {
    expect(marcas.listar([
      { data: '2026-11-12', medida: null, classificacao: 'suspensao' },
    ])).toEqual([{ rotulo: '12/11', marca: 'suspensao', anexo: false }]);
  });

  it('fica com a medida mais grave quando o mesmo dia repete', () => {
    expect(marcas.listar([
      dia('2026-11-12', null),
      dia('2026-11-12', 'advertencia'),
      dia('2026-11-12', 'justa_causa'),
    ])).toEqual([{ rotulo: '12/11', marca: 'justa_causa', anexo: false }]);
  });

  it('marca o período com anexo quando qualquer dia tem foto', () => {
    expect(marcas.listar([
      { data: '2026-11-03', medida: 'suspensao', classificacao: 'injustificada', temAnexo: true },
      { data: '2026-11-04', medida: 'suspensao', classificacao: 'injustificada' },
      { data: '2026-11-05', medida: 'advertencia', classificacao: 'injustificada', temAnexo: true },
    ])).toEqual([
      { rotulo: '03–04/11', marca: 'suspensao', anexo: true },
      { rotulo: '05/11', marca: 'advertencia', anexo: true },
    ]);
  });

  it('não leva o anexo de um período para o seguinte', () => {
    expect(marcas.listar([
      { data: '2026-11-03', medida: 'advertencia', classificacao: 'injustificada', temAnexo: true },
      { data: '2026-11-04', medida: 'suspensao', classificacao: 'injustificada' },
    ]).map((periodo) => periodo.anexo)).toEqual([true, false]);
  });
});

function dia(data: string, medida: string | null): DiaComMedida {
  return { data, medida, classificacao: 'injustificada' };
}
