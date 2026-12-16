import { describe, expect, it } from 'vitest';
import { ColaboradorCsv } from './colaborador-csv';

describe('ColaboradorCsv', () => {
  it('inclui regime, CNPJ e razão social como texto', () => {
    const csv = new ColaboradorCsv().gerar([
      {
        codigo: 'VP-1',
        nome: 'Ana',
        cpf: null,
        situacao: 'ativo',
        regime: 'pj',
        cnpj: '11444777000161',
        razaoSocial: '=Pao',
      },
    ]);
    expect(csv.split('\n')[0]).toBe('codigo;nome;cpf;situacao;regime;cnpj;razao_social');
    expect(csv.split('\n')[0]).not.toMatch(/salario|vale_alimentacao|plano_saude/);
    expect(csv).toContain('"11.444.777/0001-61"');
    expect(csv).toContain(`"'=Pao"`);
  });

  it('mantém o zero inicial do CPF com pontuação e deixa vazio quem não tem', () => {
    const base = { codigo: 'VP-1', nome: 'Ana', situacao: 'ativo', regime: 'clt', cnpj: null, razaoSocial: null } as const;
    const [, com, sem] = new ColaboradorCsv()
      .gerar([
        { ...base, cpf: '01234567890' },
        { ...base, cpf: null },
      ])
      .split('\n');
    expect(com).toBe('"VP-1";"Ana";"012.345.678-90";"ativo";"clt";"";""');
    expect(sem).toBe('"VP-1";"Ana";"";"ativo";"clt";"";""');
  });
});
