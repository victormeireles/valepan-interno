import { describe, expect, it } from 'vitest';
import type { ColaboradorVinculo, RhidPessoaVinculo } from '@/data/pessoas/ponto/PessoasPontoVinculoStore';
import { PessoasPontoVinculoManager } from './pessoas-ponto-vinculo-manager';
import { PessoasPontoVinculosConsulta } from './pessoas-ponto-vinculos-consulta';

const CPF = '52998224725';

function colaborador(id: string, extra: Partial<ColaboradorVinculo> = {}): ColaboradorVinculo {
  return { id, codigo: id, nome: id, cpf: null, situacao: 'ativo', rhidPersonId: null, foraDoPonto: false, ...extra };
}

function ponto(rhidPersonId: number, nome: string, extra: Partial<RhidPessoaVinculo> = {}): RhidPessoaVinculo {
  return { rhidPersonId, nome, cpf: null, temPis: true, ativo: true, departamento: null, ...extra };
}

class StoreFalso {
  constructor(
    readonly pessoas: ColaboradorVinculo[],
    readonly rhid: RhidPessoaVinculo[],
  ) {}
  colaboradores = async () => this.pessoas;
  colaborador = async (id: string) => this.pessoas.find((pessoa) => pessoa.id === id) ?? null;
  pessoasRhid = async () => this.rhid;
  cadastroSincronizadoEm = async () => null;
  vincular = async (id: string, rhidPersonId: number) => {
    const alvo = this.pessoas.find((pessoa) => pessoa.id === id);
    if (!alvo || alvo.rhidPersonId != null) return false;
    Object.assign(alvo, { rhidPersonId, foraDoPonto: false });
    return true;
  };
  deixarPendente = async (id: string) => this.soltar(id, false);
  marcarForaDoPonto = async (id: string) => this.soltar(id, true);
  private soltar(id: string, foraDoPonto: boolean) {
    Object.assign(this.pessoas.find((pessoa) => pessoa.id === id) ?? {}, { rhidPersonId: null, foraDoPonto });
  }
}

describe('PessoasPontoVinculoManager', () => {
  it('não rouba a pessoa do ponto de outro colaborador ativo', async () => {
    const store = new StoreFalso([colaborador('Ana', { rhidPersonId: 1 }), colaborador('Bia')], [ponto(1, 'Ana')]);
    expect(await new PessoasPontoVinculoManager(store).vincular('Bia', 1)).toEqual({
      ok: false,
      erro: 'Já vinculada a Ana.',
    });
    expect(store.pessoas[0].rhidPersonId).toBe(1);
  });

  it('na recontratação, tira o vínculo do cadastro desligado', async () => {
    const antigo = colaborador('antigo', { rhidPersonId: 1, situacao: 'desligado' });
    const store = new StoreFalso([antigo, colaborador('novo')], [ponto(1, 'Ana')]);
    expect(await new PessoasPontoVinculoManager(store).vincular('novo', 1)).toEqual({ ok: true });
    expect(store.pessoas.map((pessoa) => pessoa.rhidPersonId)).toEqual([null, 1]);
  });

  it('desvincular com CPF igual segura a pessoa fora do ponto', async () => {
    const store = new StoreFalso(
      [colaborador('Ana', { rhidPersonId: 1, cpf: CPF }), colaborador('Bia', { rhidPersonId: 2 })],
      [ponto(1, 'Ana', { cpf: CPF }), ponto(2, 'Bia')],
    );
    const manager = new PessoasPontoVinculoManager(store);
    expect(await manager.desvincular('Ana')).toEqual({ ok: true, foraDoPonto: true });
    expect(await manager.desvincular('Bia')).toEqual({ ok: true, foraDoPonto: false });
    expect(store.pessoas.map((pessoa) => pessoa.foraDoPonto)).toEqual([true, false]);
  });
});

describe('PessoasPontoVinculosConsulta', () => {
  it('separa pendentes, vinculados, fora do ponto e quem sobra no RHiD', async () => {
    const store = new StoreFalso(
      [
        colaborador('Ana Souza'),
        colaborador('Bia Lima', { rhidPersonId: 2 }),
        colaborador('Caio Reis', { foraDoPonto: true }),
        colaborador('Davi Melo', { situacao: 'desligado', rhidPersonId: 4 }),
      ],
      [ponto(1, 'ANA SOUZA'), ponto(2, 'BIA LIMA', { ativo: false }), ponto(4, 'DAVI MELO'), ponto(5, 'X Y', { ativo: false })],
    );
    const dados = await new PessoasPontoVinculosConsulta(store, { porColaborador: async () => new Map() }).ler();
    expect(dados.pendentes).toMatchObject([{ id: 'Ana Souza', sugestao: { rhidPersonId: 1, motivo: 'nome_igual' } }]);
    expect(dados.vinculados[0].alerta).toContain('Inativo no RHiD');
    expect(dados.foraDoPonto.map((pessoa) => pessoa.id)).toEqual(['Caio Reis']);
    expect(dados.sobrando.map((pessoa) => pessoa.nome)).toEqual(['DAVI MELO']);
    expect(dados.livres).toHaveLength(3);
  });
});
