export const METODOS_HTTP_API = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

export type MetodoHttpApi = (typeof METODOS_HTTP_API)[number];

export const AREAS_API_DOCS = [
  { id: 'auth', arquivo: 'auth.md', titulo: 'Autenticação' },
  { id: 'integracao', arquivo: 'integracao.md', titulo: 'Integração externa' },
  { id: 'producao', arquivo: 'producao.md', titulo: 'Produção' },
  { id: 'pedidos', arquivo: 'pedidos.md', titulo: 'Ordens e pedidos' },
  { id: 'saidas', arquivo: 'saidas.md', titulo: 'Saídas' },
  { id: 'consulta', arquivo: 'consulta.md', titulo: 'Consultas e etiquetas' },
  { id: 'estoque', arquivo: 'estoque.md', titulo: 'Estoque e insumos' },
  { id: 'paineis', arquivo: 'paineis.md', titulo: 'Painéis' },
  { id: 'fotos', arquivo: 'fotos.md', titulo: 'Fotos' },
  { id: 'cadastros', arquivo: 'cadastros.md', titulo: 'Pessoas, configuração e reclamações' },
] as const;

export type AreaApiDocs = (typeof AREAS_API_DOCS)[number]['id'];

export type ApiRotaFicha = {
  area: AreaApiDocs;
  metodo: MetodoHttpApi;
  caminho: string;
  resumo: string;
  entrada: string;
  resposta: string;
  erros: string;
  /** Checagem da própria rota, além do middleware. */
  autenticacaoExtra?: string;
};

export function chaveApiRota(rota: { metodo: string; caminho: string }): string {
  return `${rota.metodo} ${rota.caminho}`;
}

export function compararApiRotas(
  esquerda: { metodo: MetodoHttpApi; caminho: string },
  direita: { metodo: MetodoHttpApi; caminho: string },
): number {
  const porCaminho = esquerda.caminho.localeCompare(direita.caminho);
  if (porCaminho !== 0) return porCaminho;
  return METODOS_HTTP_API.indexOf(esquerda.metodo) - METODOS_HTTP_API.indexOf(direita.metodo);
}
