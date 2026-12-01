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

  sucessoAoGravar(
    operacao: OperacaoGravacaoPerda,
    data: string,
    inicio: string,
    fim: string,
  ): string {
    if (data < inicio || data > fim) {
      return 'Perda salva. A data está fora do período filtrado.';
    }
    return operacao === 'criada' ? 'Perda lançada.' : 'Perda atualizada.';
  }
}

export type OperacaoGravacaoPerda = 'criada' | 'atualizada';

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

export function mensagemSucessoPerda(
  operacao: OperacaoGravacaoPerda,
  data: string,
  inicio: string,
  fim: string,
): string {
  return catalogoMensagens.sucessoAoGravar(operacao, data, inicio, fim);
}
