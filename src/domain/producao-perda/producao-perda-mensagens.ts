export class ProducaoPerdaMensagens {
  setorAusente(nome: string): string {
    return `Cadastre o setor ${nome} em Pessoas para lançar perdas.`;
  }

  dataFuturaOuInvalida(): string {
    return 'A data não pode ser futura.';
  }

  turnoIndisponivel(): string {
    return 'Turno indisponível.';
  }

  produtoAtivoObrigatorio(): string {
    return 'Escolha um produto ativo.';
  }

  embalagemSemProduto(): string {
    return 'Embalagem não leva produto.';
  }

  quantidadeInvalida(): string {
    return 'Informe a quantidade.';
  }

  observacaoAcimaDoLimite(): string {
    return 'A observação passa de 500 caracteres.';
  }

  fotoObrigatoria(): string {
    return 'A foto é obrigatória.';
  }
}

const catalogoMensagens = new ProducaoPerdaMensagens();

export function mensagemSetorAusente(nome: string): string {
  return catalogoMensagens.setorAusente(nome);
}

export function mensagemDataFuturaOuInvalida(): string {
  return catalogoMensagens.dataFuturaOuInvalida();
}

export function mensagemTurnoIndisponivel(): string {
  return catalogoMensagens.turnoIndisponivel();
}

export function mensagemProdutoAtivoObrigatorio(): string {
  return catalogoMensagens.produtoAtivoObrigatorio();
}

export function mensagemEmbalagemSemProduto(): string {
  return catalogoMensagens.embalagemSemProduto();
}

export function mensagemQuantidadeInvalida(): string {
  return catalogoMensagens.quantidadeInvalida();
}

export function mensagemObservacaoAcimaDoLimite(): string {
  return catalogoMensagens.observacaoAcimaDoLimite();
}

export function mensagemFotoObrigatoria(): string {
  return catalogoMensagens.fotoObrigatoria();
}
