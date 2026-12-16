import { RhidCpf } from '@/domain/pessoas/ponto/rhid-cpf';
import { RhidPis } from '@/domain/pessoas/ponto/rhid-pis';
import { RhidVinculoMatcher } from '@/domain/pessoas/ponto/rhid-vinculo-matcher';
import type { PessoasPontoStore } from '@/data/pessoas/ponto/PessoasPontoStore';
import type { RhidDepartmentClient } from '@/lib/rhid/rhid-department-client';
import type { RhidPersonClient } from '@/lib/rhid/rhid-person-client';

export class RhidCadastroSync {
  constructor(
    private readonly pessoas: RhidPersonClient,
    private readonly departamentos: RhidDepartmentClient,
    private readonly store: PessoasPontoStore,
    private readonly cpfs = new RhidCpf(),
    private readonly pis = new RhidPis(),
  ) {}

  async executar(): Promise<number> {
    const [people, departments] = await Promise.all([this.pessoas.listAll(), this.departamentos.listAll()]);
    await this.store.salvarPessoas(
      people.map((pessoa) => ({
        rhidPersonId: pessoa.id,
        nome: pessoa.name,
        cpf: this.cpfs.normalizar(pessoa.cpf),
        pis: this.pis.chave(pessoa.pis),
        rhidDepartmentId: pessoa.idDepartment,
        status: pessoa.status,
      })),
    );
    await this.store.salvarDepartamentos(departments.map((item) => ({ id: item.id, nome: item.name })));
    const match = new RhidVinculoMatcher().match(
      people.map((pessoa) => ({ rhidPersonId: pessoa.id, nome: pessoa.name, cpf: pessoa.cpf })),
      await this.store.listarColaboradores(),
    );
    return this.store.aplicarAutos(match.auto);
  }
}
