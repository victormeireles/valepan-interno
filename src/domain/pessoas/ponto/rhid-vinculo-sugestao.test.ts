import { describe, expect, it } from 'vitest';
import { RhidVinculoSugestor, type RhidCandidato } from './rhid-vinculo-sugestao';

const CPF_A = '529.982.247-25';
const CPF_B = '111.444.777-35';

function candidato(rhidPersonId: number, nome: string, extra: Partial<RhidCandidato> = {}): RhidCandidato {
  return { rhidPersonId, nome, cpf: null, ativo: true, ...extra };
}

describe('RhidVinculoSugestor', () => {
  const sugestor = new RhidVinculoSugestor();

  it('acha o nome igual sem ligar para acento, caixa e partículas', () => {
    expect(
      sugestor.sugerir({ nome: 'José Vítor da Silva', cpf: null }, [candidato(1, 'JOSE VITOR SILVA')]),
    ).toEqual({ rhidPersonId: 1, motivo: 'nome_igual' });
  });

  it('CPF igual vale mais que nome igual', () => {
    const candidatos = [candidato(1, 'Ana Souza'), candidato(2, 'Ana S', { cpf: CPF_A })];
    expect(sugestor.sugerir({ nome: 'Ana Souza', cpf: CPF_A }, candidatos)).toEqual({
      rhidPersonId: 2,
      motivo: 'cpf_igual',
    });
  });

  it('não sugere homônimo com outro CPF', () => {
    expect(
      sugestor.sugerir({ nome: 'Ana Souza', cpf: CPF_A }, [candidato(1, 'Ana Souza', { cpf: CPF_B })]),
    ).toBeNull();
  });

  it('nome parecido exige o primeiro nome e a maior parte do resto', () => {
    const pessoa = { nome: 'Maria Clara Silva Rodrigues', cpf: null };
    expect(sugestor.sugerir(pessoa, [candidato(1, 'Maria Clara Rodrigues')])?.motivo).toBe('nome_parecido');
    expect(sugestor.sugerir(pessoa, [candidato(1, 'Maria Silva Souza Lima')])).toBeNull();
    expect(sugestor.sugerir(pessoa, [candidato(1, 'Joana Clara Silva Rodrigues')])).toBeNull();
  });

  it('prefere o ativo e não escolhe entre dois iguais', () => {
    const pessoa = { nome: 'Ana Souza', cpf: null };
    const inativo = candidato(1, 'Ana Souza', { ativo: false });
    expect(sugestor.sugerir(pessoa, [inativo, candidato(2, 'Ana Souza')])?.rhidPersonId).toBe(2);
    expect(sugestor.sugerir(pessoa, [candidato(2, 'Ana Souza'), candidato(3, 'Ana Souza')])).toBeNull();
  });
});
