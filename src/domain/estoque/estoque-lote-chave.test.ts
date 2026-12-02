import { describe, expect, it } from 'vitest';
import { resolverLoteChave } from './estoque-lote-chave';

describe('resolverLoteChave', () => {
  it('fica vazio sem data e sem número', () => {
    expect(resolverLoteChave({})).toEqual({ status: 'vazio' });
    expect(resolverLoteChave({ dataFabricacao: '  ', numeroLote: null })).toEqual({
      status: 'vazio',
    });
  });

  it('calcula o número quando só a data vem', () => {
    expect(resolverLoteChave({ dataFabricacao: '2026-06-08' })).toEqual({
      status: 'valido',
      lote: { dataFabricacao: '2026-06-08', numeroLote: 159 },
    });
  });

  it('calcula a data quando só o número vem', () => {
    expect(
      resolverLoteChave({ numeroLote: 360, dataReferencia: '2027-01-10' }),
    ).toEqual({
      status: 'valido',
      lote: { dataFabricacao: '2026-12-26', numeroLote: 360 },
    });
  });

  it('aceita os dois quando batem e recusa quando divergem', () => {
    expect(
      resolverLoteChave({ dataFabricacao: '2026-06-08', numeroLote: 159 }),
    ).toEqual({
      status: 'valido',
      lote: { dataFabricacao: '2026-06-08', numeroLote: 159 },
    });
    expect(
      resolverLoteChave({ dataFabricacao: '2026-06-08', numeroLote: 160 }),
    ).toEqual({ status: 'recusado', motivo: 'Data e número de lote não batem.' });
  });

  it('recusa data inválida, número inválido e número sem data de referência', () => {
    expect(resolverLoteChave({ dataFabricacao: '2026-02-30' })).toEqual({
      status: 'recusado',
      motivo: 'Data de fabricação inválida.',
    });
    expect(resolverLoteChave({ dataFabricacao: '2026-06-08T10:00' })).toEqual({
      status: 'recusado',
      motivo: 'Data de fabricação inválida.',
    });
    expect(resolverLoteChave({ dataFabricacao: '2026-06-08xyz' })).toEqual({
      status: 'recusado',
      motivo: 'Data de fabricação inválida.',
    });
    expect(resolverLoteChave({ numeroLote: 0, dataReferencia: '2026-06-08' })).toEqual({
      status: 'recusado',
      motivo: 'Número de lote inválido.',
    });
    expect(resolverLoteChave({ numeroLote: 159 })).toEqual({
      status: 'recusado',
      motivo: 'Número de lote inválido.',
    });
  });
});
