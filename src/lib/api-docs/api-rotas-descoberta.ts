import fs from 'node:fs';
import path from 'node:path';
import {
  METODOS_HTTP_API,
  compararApiRotas,
  type MetodoHttpApi,
} from './api-rota-ficha';

export type ApiRotaDescoberta = {
  metodo: MetodoHttpApi;
  caminho: string;
};

export class ApiRotasDescoberta {
  constructor(
    private readonly raiz = path.join(process.cwd(), 'src', 'app', 'api'),
  ) {}

  listar(): ApiRotaDescoberta[] {
    return this.arquivos(this.raiz)
      .flatMap((arquivo) => this.rotasDoArquivo(arquivo))
      .sort(compararApiRotas);
  }

  private rotasDoArquivo(arquivo: string): ApiRotaDescoberta[] {
    const texto = fs.readFileSync(arquivo, 'utf8');
    const caminho = this.caminhoDe(arquivo);
    return METODOS_HTTP_API.filter((metodo) => this.exporta(texto, metodo)).map(
      (metodo) => ({ metodo, caminho }),
    );
  }

  private exporta(texto: string, metodo: MetodoHttpApi): boolean {
    const funcao = new RegExp(`export\\s+async\\s+function\\s+${metodo}\\b`);
    const agrupado = new RegExp(`export\\s+const\\s*\\{[^}]*\\b${metodo}\\b[^}]*\\}`);
    return funcao.test(texto) || agrupado.test(texto);
  }

  private caminhoDe(arquivo: string): string {
    const app = path.join(process.cwd(), 'src', 'app');
    const relativo = path.relative(app, arquivo).replaceAll('\\', '/');
    return `/${relativo.replace(/\/route\.ts$/, '')}`;
  }

  private arquivos(diretorio: string): string[] {
    const entradas = fs.readdirSync(diretorio, { withFileTypes: true });
    return entradas.flatMap((entrada) => {
      const completo = path.join(diretorio, entrada.name);
      if (entrada.isDirectory()) return this.arquivos(completo);
      return entrada.name === 'route.ts' ? [completo] : [];
    });
  }
}
