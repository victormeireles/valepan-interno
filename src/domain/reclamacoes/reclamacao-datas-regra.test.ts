import { describe, expect, it } from 'vitest';
import {
  FABRICACAO_ANO_INVALIDO,
  FABRICACAO_FUTURA,
  PROBLEMA_ANO_INVALIDO,
  PROBLEMA_ANTES_DA_FABRICACAO,
  PROBLEMA_FUTURO,
  validarReclamacaoDatas,
} from './reclamacao-datas-regra';

const hoje = '2026-12-18';
const validar = (dataFabricacao: string, dataProblema: string) =>
  validarReclamacaoDatas({ dataFabricacao, dataProblema }, hoje);

describe('validarReclamacaoDatas', () => {
  it('aceita problema no mesmo dia ou depois da fabricação', () => {
    expect(validar('2026-12-18', '2026-12-18')).toBeNull();
    expect(validar('2026-12-01', '2026-12-10')).toBeNull();
  });

  it('recusa os erros que já aconteceram', () => {
    expect(validar('0001-01-01', '2026-10-01')).toBe(FABRICACAO_ANO_INVALIDO);
    expect(validar('2026-08-18', '0226-09-07')).toBe(PROBLEMA_ANO_INVALIDO);
    expect(validar('2026-10-28', '2026-10-26')).toBe(PROBLEMA_ANTES_DA_FABRICACAO);
  });

  it('recusa data futura', () => {
    expect(validar('2026-12-19', '2026-12-19')).toBe(FABRICACAO_FUTURA);
    expect(validar('2026-12-18', '2026-12-19')).toBe(PROBLEMA_FUTURO);
  });
});
