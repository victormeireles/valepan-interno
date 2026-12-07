import { describe, expect, it } from 'vitest';
import { FaltaAnexoPeriodo } from './falta-anexo-periodo';

describe('FaltaAnexoPeriodo', () => {
  const regra = new FaltaAnexoPeriodo();

  it('leva o anexo do primeiro dia para o último quando o fim ainda não tem foto', () => {
    expect(regra.paraUltimoDia([
      { id: 'inicio', temAnexo: true },
      { id: 'meio', temAnexo: false },
      { id: 'fim', temAnexo: false },
    ])).toEqual({ de: 'inicio', para: 'fim' });
  });

  it('mantém a foto que já está no último dia', () => {
    expect(regra.paraUltimoDia([
      { id: 'inicio', temAnexo: true },
      { id: 'fim', temAnexo: true },
    ])).toBeNull();
  });

  it('não move um dia isolado', () => {
    expect(regra.paraUltimoDia([{ id: 'unico', temAnexo: true }])).toBeNull();
  });
});
