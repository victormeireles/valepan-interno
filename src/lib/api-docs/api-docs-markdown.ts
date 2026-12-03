import { ApiDocsFichaMarkdown } from './api-docs-ficha-markdown';
import { AREAS_API_DOCS, type ApiRotaFicha, type AreaApiDocs } from './api-rota-ficha';

export type ApiDocsArquivo = {
  nome: string;
  conteudo: string;
};

const AVISO =
  'Gerado a partir de `src/lib/api-docs`. Não edite este arquivo. Altere a ficha e rode `npm run docs:api`.';

export class ApiDocsMarkdown {
  constructor(
    private readonly fichas: readonly ApiRotaFicha[],
    private readonly fichaMarkdown = new ApiDocsFichaMarkdown(),
  ) {}

  renderizar(): ApiDocsArquivo[] {
    const porArea = this.agrupar();
    const areas = AREAS_API_DOCS.map((area) =>
      this.arquivoDaArea(area, porArea.get(area.id) ?? []),
    );
    return [{ nome: 'README.md', conteudo: this.indice(porArea) }, ...areas];
  }

  private agrupar(): Map<AreaApiDocs, ApiRotaFicha[]> {
    const mapa = new Map<AreaApiDocs, ApiRotaFicha[]>();
    for (const ficha of this.fichas) {
      const lista = mapa.get(ficha.area) ?? [];
      lista.push(ficha);
      mapa.set(ficha.area, lista);
    }
    return mapa;
  }

  private arquivoDaArea(
    area: (typeof AREAS_API_DOCS)[number],
    fichas: ApiRotaFicha[],
  ): ApiDocsArquivo {
    const corpo = fichas.map((ficha) => this.fichaMarkdown.formatar(ficha)).join('\n');
    const conteudo = [`# ${area.titulo}`, '', AVISO, '', '[Índice](./README.md)', '', corpo].join(
      '\n',
    );
    return { nome: area.arquivo, conteudo };
  }

  private indice(porArea: Map<AreaApiDocs, ApiRotaFicha[]>): string {
    const introducao = [
      '# APIs do sistema interno',
      '',
      'Consulta das rotas HTTP em `src/app/api`. A fonte é `src/lib/api-docs`. Estes arquivos são gerados: altere a ficha e rode `npm run docs:api`.',
      '',
      'O middleware exige sessão, salvo nas rotas públicas. Quando o mapa pede nível editar, GET e HEAD exigem só ler. O texto de autenticação já aplica essa regra ao método.',
      '',
      'O guia de integração externa de saídas, com exemplos, continua em [API_SAIDAS.md](../API_SAIDAS.md).',
      '',
    ];
    const secoes = AREAS_API_DOCS.map((area) => this.secao(area, porArea.get(area.id) ?? []));
    return [...introducao, ...secoes].join('\n');
  }

  private secao(area: (typeof AREAS_API_DOCS)[number], fichas: ApiRotaFicha[]): string {
    const linhas = fichas.map(
      (ficha) => `- \`${ficha.metodo}\` \`${ficha.caminho}\` — ${ficha.resumo}`,
    );
    return [`## ${area.titulo}`, '', `Detalhe em [${area.arquivo}](./${area.arquivo}).`, '', ...linhas, ''].join(
      '\n',
    );
  }
}
