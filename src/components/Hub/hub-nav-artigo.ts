const PREPOSICAO_POR_TITULO: Record<string, string> = {
  Fermentação: 'da Fermentação',
  Forno: 'do Forno',
  Embalagem: 'da Embalagem',
};

/** Preposição + título para rótulos acessíveis ("da Fermentação", "do Forno"). */
export function preposicaoComTitulo(titulo: string): string {
  return PREPOSICAO_POR_TITULO[titulo] ?? `da ${titulo}`;
}
