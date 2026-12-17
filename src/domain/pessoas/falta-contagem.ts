/** Dia de suspensão é medida aplicada pela empresa: aparece na lista, mas não conta como falta. */
export class FaltaContagem {
  conta(classificacao: string): boolean {
    return classificacao !== 'suspensao';
  }

  /** Com o filtro em "Suspensões", os números da tela são os dias suspensos. */
  contaNoFiltro(classificacao: string, filtro: string): boolean {
    return filtro === 'suspensao' || this.conta(classificacao);
  }
}
