export class ProducaoPerdaMensagens {
  setorAusente(nome: string): string {
    return `Cadastre o setor ${nome} em Pessoas para lançar perdas.`;
  }
}

const catalogoMensagens = new ProducaoPerdaMensagens();

export function mensagemSetorAusente(nome: string): string {
  return catalogoMensagens.setorAusente(nome);
}
