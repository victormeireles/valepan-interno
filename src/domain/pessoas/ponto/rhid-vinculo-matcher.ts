import { RhidCpf } from './rhid-cpf';

export type RhidPessoaParaVinculo = {
  rhidPersonId: number;
  nome: string;
  cpf: string | number | null;
};

export type ColaboradorParaVinculo = {
  id: string;
  nome: string;
  cpf: string | null;
  situacao: string;
  rhidPersonId: number | null;
};

export type VinculoAuto = {
  colaboradorId: string;
  rhidPersonId: number;
};

export type VinculoPendencia =
  | { tipo: 'so_rhid'; rhidPersonId: number; nome: string; cpf: string | null }
  | { tipo: 'so_pessoas'; colaboradorId: string; nome: string; cpf: string | null }
  | { tipo: 'ambiguo'; cpf: string; rhidPersonIds: number[]; colaboradorIds: string[] }
  | { tipo: 'conflito'; colaboradorId: string; rhidPersonId: number; cpf: string };

const SITUACOES_VINCULO = new Set(['ativo', 'admissao_prevista']);

export class RhidVinculoMatcher {
  constructor(private readonly cpfs = new RhidCpf()) {}

  match(
    pessoas: RhidPessoaParaVinculo[],
    colaboradores: ColaboradorParaVinculo[],
  ): { auto: VinculoAuto[]; pendencias: VinculoPendencia[] } {
    const porCpfRhid = this.agruparRhid(pessoas);
    const porCpfColab = this.agruparColaboradores(colaboradores);
    const auto: VinculoAuto[] = [];
    const pendencias: VinculoPendencia[] = [];
    const cpfs = new Set([...porCpfRhid.keys(), ...porCpfColab.keys()]);

    for (const cpf of cpfs) {
      this.decidir(cpf, porCpfRhid.get(cpf) ?? [], porCpfColab.get(cpf) ?? [], auto, pendencias);
    }

    for (const colaborador of colaboradores) {
      if (!SITUACOES_VINCULO.has(colaborador.situacao)) continue;
      if (colaborador.rhidPersonId != null) continue;
      if (this.cpfs.normalizar(colaborador.cpf)) continue;
      pendencias.push({
        tipo: 'so_pessoas',
        colaboradorId: colaborador.id,
        nome: colaborador.nome,
        cpf: null,
      });
    }

    return { auto, pendencias };
  }

  private decidir(
    cpf: string,
    rhid: RhidPessoaParaVinculo[],
    colaboradores: ColaboradorParaVinculo[],
    auto: VinculoAuto[],
    pendencias: VinculoPendencia[],
  ): void {
    const elegiveis = colaboradores.filter((item) => SITUACOES_VINCULO.has(item.situacao));
    if (rhid.length === 1 && elegiveis.length === 1) {
      this.parUnico(elegiveis[0], rhid[0], cpf, auto, pendencias);
      return;
    }
    if (rhid.length === 0) {
      this.soPessoas(elegiveis, pendencias);
      return;
    }
    if (elegiveis.length === 0) {
      this.soRhid(rhid, pendencias);
      return;
    }
    pendencias.push({
      tipo: 'ambiguo',
      cpf,
      rhidPersonIds: rhid.map((item) => item.rhidPersonId),
      colaboradorIds: elegiveis.map((item) => item.id),
    });
  }

  private parUnico(
    colaborador: ColaboradorParaVinculo,
    pessoa: RhidPessoaParaVinculo,
    cpf: string,
    auto: VinculoAuto[],
    pendencias: VinculoPendencia[],
  ): void {
    if (colaborador.rhidPersonId == null) {
      auto.push({ colaboradorId: colaborador.id, rhidPersonId: pessoa.rhidPersonId });
      return;
    }
    if (colaborador.rhidPersonId !== pessoa.rhidPersonId) {
      pendencias.push({
        tipo: 'conflito',
        colaboradorId: colaborador.id,
        rhidPersonId: pessoa.rhidPersonId,
        cpf,
      });
    }
  }

  private soPessoas(elegiveis: ColaboradorParaVinculo[], pendencias: VinculoPendencia[]): void {
    for (const colaborador of elegiveis) {
      if (colaborador.rhidPersonId != null) continue;
      pendencias.push({
        tipo: 'so_pessoas',
        colaboradorId: colaborador.id,
        nome: colaborador.nome,
        cpf: colaborador.cpf,
      });
    }
  }

  private soRhid(pessoas: RhidPessoaParaVinculo[], pendencias: VinculoPendencia[]): void {
    for (const pessoa of pessoas) {
      pendencias.push({
        tipo: 'so_rhid',
        rhidPersonId: pessoa.rhidPersonId,
        nome: pessoa.nome,
        cpf: this.cpfs.normalizar(pessoa.cpf),
      });
    }
  }

  private agruparRhid(pessoas: RhidPessoaParaVinculo[]): Map<string, RhidPessoaParaVinculo[]> {
    const mapa = new Map<string, RhidPessoaParaVinculo[]>();
    for (const pessoa of pessoas) {
      const cpf = this.cpfs.normalizar(pessoa.cpf);
      if (!cpf) continue;
      const lista = mapa.get(cpf) ?? [];
      lista.push(pessoa);
      mapa.set(cpf, lista);
    }
    return mapa;
  }

  private agruparColaboradores(
    colaboradores: ColaboradorParaVinculo[],
  ): Map<string, ColaboradorParaVinculo[]> {
    const mapa = new Map<string, ColaboradorParaVinculo[]>();
    for (const colaborador of colaboradores) {
      const cpf = this.cpfs.normalizar(colaborador.cpf);
      if (!cpf) continue;
      const lista = mapa.get(cpf) ?? [];
      lista.push(colaborador);
      mapa.set(cpf, lista);
    }
    return mapa;
  }
}
