export class PerfilOperacoes {
  static readonly NOME = 'Operações';

  liberaTodosSetores(nomes: readonly string[]): boolean {
    return nomes.includes(PerfilOperacoes.NOME);
  }
}
