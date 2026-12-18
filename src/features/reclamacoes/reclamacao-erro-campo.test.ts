import { describe, expect, it } from 'vitest';
import {
  validarReclamacaoSave,
  type ReclamacaoSaveInput,
} from '@/domain/reclamacoes/reclamacao-input';
import { campoDoErroReclamacao } from './reclamacao-erro-campo';

const base: ReclamacaoSaveInput = {
  clienteId: 'c1',
  produtoId: 'p1',
  categoriaId: 'k1',
  exigeObservacao: false,
  observacao: null,
  dataFabricacao: '2026-11-30',
  dataProblema: '2026-12-09',
  quantidade: 1,
  unidade: 'caixas',
  fotosCount: 0,
};

function campo(alteracao: Partial<ReclamacaoSaveInput>): string | null {
  const erro = validarReclamacaoSave({ ...base, ...alteracao }, '2026-12-18');
  return erro ? campoDoErroReclamacao(erro) : null;
}

describe('campoDoErroReclamacao', () => {
  it('aponta o campo da data recusada', () => {
    expect(campo({})).toBeNull();
    expect(campo({ dataProblema: '2026-11-01' })).toBe('dataProblema');
    expect(campo({ dataProblema: '0226-12-09' })).toBe('dataProblema');
    expect(campo({ dataFabricacao: '0001-01-01' })).toBe('dataFabricacao');
  });

  it('mantém observação e quantidade', () => {
    expect(campo({ exigeObservacao: true })).toBe('observacao');
    expect(campo({ quantidade: 0 })).toBe('quantidade');
  });
});
