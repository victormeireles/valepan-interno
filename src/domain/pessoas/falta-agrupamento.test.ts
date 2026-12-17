import { describe, expect, it } from 'vitest';
import { FaltaAgrupamento } from './falta-agrupamento';

describe('FaltaAgrupamento', () => {
  it('junta as faltas ativas de cada pessoa', () => {
    const linhas = new FaltaAgrupamento().porPessoa([
      { codigo: 'VP-2', nome: 'Bia', cancelada: false, setorNome: 'Forno', turnoNome: 'Noite', situacao: 'afastado', afastamento: 'abandono', avisoAtivo: false },
      { codigo: 'VP-1', nome: 'Ana', cancelada: false, setorNome: 'Embalagem', turnoNome: 'Manhã', situacao: 'ativo', afastamento: null, avisoAtivo: true },
      { codigo: 'VP-1', nome: 'Ana', cancelada: false, setorNome: 'Embalagem', turnoNome: 'Manhã', situacao: 'ativo', afastamento: null, avisoAtivo: true },
      { codigo: 'VP-1', nome: 'Ana', cancelada: true, setorNome: 'Embalagem', turnoNome: 'Manhã', situacao: 'ativo', afastamento: null, avisoAtivo: true },
    ]);
    expect(linhas).toEqual([
      { codigo: 'VP-1', nome: 'Ana', faltas: 2, setorNome: 'Embalagem', turnoNome: 'Manhã', situacao: 'ativo', afastamento: null, avisoAtivo: true },
      { codigo: 'VP-2', nome: 'Bia', faltas: 1, setorNome: 'Forno', turnoNome: 'Noite', situacao: 'afastado', afastamento: 'abandono', avisoAtivo: false },
    ]);
  });

  it('mantém na lista quem só tem suspensão, sem contar falta', () => {
    const pessoa = { codigo: 'VP-1', nome: 'Ana', cancelada: false, setorNome: null, turnoNome: null, situacao: 'ativo' as const, afastamento: null, avisoAtivo: false };
    const linhas = new FaltaAgrupamento().porPessoa(
      [{ ...pessoa, classificacao: 'suspensao' }, { ...pessoa, codigo: 'VP-2', nome: 'Bia', classificacao: 'injustificada' }],
      (item) => item.classificacao !== 'suspensao',
    );
    expect(linhas.map((linha) => [linha.codigo, linha.faltas])).toEqual([['VP-2', 1], ['VP-1', 0]]);
  });
});
