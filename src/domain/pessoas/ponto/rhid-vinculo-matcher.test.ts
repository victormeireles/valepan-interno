import { describe, expect, it } from 'vitest';
import { RhidCpf } from './rhid-cpf';
import { RhidVinculoMatcher } from './rhid-vinculo-matcher';

const cpf = '39053344705';

describe('RhidCpf', () => {
  it('normaliza CPF com máscara e rejeita inválido', () => {
    const normalizador = new RhidCpf();
    expect(normalizador.normalizar('390.533.447-05')).toBe(cpf);
    expect(normalizador.normalizar('111')).toBeNull();
  });
});

describe('RhidVinculoMatcher', () => {
  const matcher = new RhidVinculoMatcher();

  it('vincula automaticamente CPF único de colaborador ativo sem id', () => {
    const resultado = matcher.match(
      [{ rhidPersonId: 10, nome: 'Ana', cpf }],
      [{ id: 'c1', nome: 'Ana', cpf, situacao: 'ativo', rhidPersonId: null }],
    );
    expect(resultado.auto).toEqual([{ colaboradorId: 'c1', rhidPersonId: 10 }]);
    expect(resultado.pendencias).toEqual([]);
  });

  it('não revincular quem já aponta para o mesmo id', () => {
    const resultado = matcher.match(
      [{ rhidPersonId: 10, nome: 'Ana', cpf }],
      [{ id: 'c1', nome: 'Ana', cpf, situacao: 'ativo', rhidPersonId: 10 }],
    );
    expect(resultado.auto).toEqual([]);
    expect(resultado.pendencias).toEqual([]);
  });

  it('marca conflito quando o id gravado é outro', () => {
    const resultado = matcher.match(
      [{ rhidPersonId: 10, nome: 'Ana', cpf }],
      [{ id: 'c1', nome: 'Ana', cpf, situacao: 'ativo', rhidPersonId: 99 }],
    );
    expect(resultado.pendencias[0]?.tipo).toBe('conflito');
  });

  it('não vincula desligado e lista a pessoa só no RHiD', () => {
    const resultado = matcher.match(
      [{ rhidPersonId: 10, nome: 'Ana', cpf }],
      [{ id: 'c1', nome: 'Ana', cpf, situacao: 'desligado', rhidPersonId: null }],
    );
    expect(resultado.auto).toEqual([]);
    expect(resultado.pendencias[0]?.tipo).toBe('so_rhid');
  });

  it('lista colaborador ativo sem par no RHiD', () => {
    const resultado = matcher.match(
      [],
      [{ id: 'c1', nome: 'Ana', cpf, situacao: 'ativo', rhidPersonId: null }],
    );
    expect(resultado.pendencias).toEqual([
      { tipo: 'so_pessoas', colaboradorId: 'c1', nome: 'Ana', cpf },
    ]);
  });
});
