import fs from 'node:fs';
import path from 'node:path';
import { ApiDocsMarkdown } from '../src/lib/api-docs/api-docs-markdown';
import { ApiRotasCatalogo } from '../src/lib/api-docs/api-rotas-catalogo';

const destino = path.join(process.cwd(), 'docs', 'api');
const arquivos = new ApiDocsMarkdown(new ApiRotasCatalogo().listar()).renderizar();

fs.mkdirSync(destino, { recursive: true });
for (const arquivo of arquivos) {
  fs.writeFileSync(path.join(destino, arquivo.nome), arquivo.conteudo);
}

console.log(`Documentação gerada em docs/api (${arquivos.length} arquivos).`);
