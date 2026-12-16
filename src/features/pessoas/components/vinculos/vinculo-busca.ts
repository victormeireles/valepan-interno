/** Busca por todas as palavras digitadas, sem ligar para acento ou caixa. */
export class VinculoBusca {
  filtrar<T>(itens: T[], termo: string, texto: (item: T) => string): T[] {
    const palavras = this.normalizar(termo).split(/\s+/).filter(Boolean);
    if (palavras.length === 0) return itens;
    return itens.filter((item) => {
      const alvo = this.normalizar(texto(item));
      return palavras.every((palavra) => alvo.includes(palavra));
    });
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  }
}
