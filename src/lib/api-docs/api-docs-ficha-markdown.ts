import { ApiRotaAutenticacaoDescritor } from './api-rota-autenticacao-descritor';
import type { ApiRotaFicha } from './api-rota-ficha';

export class ApiDocsFichaMarkdown {
  constructor(private readonly autenticacao = new ApiRotaAutenticacaoDescritor()) {}

  formatar(ficha: ApiRotaFicha): string {
    const acesso = this.autenticacao.descrever(
      ficha.caminho,
      ficha.metodo,
      ficha.autenticacaoExtra,
    );
    return [
      `## ${ficha.metodo} \`${ficha.caminho}\``,
      '',
      ficha.resumo,
      '',
      `**Autenticação.** ${acesso}`,
      '',
      `**Entrada.** ${ficha.entrada}`,
      '',
      `**Resposta.** ${ficha.resposta}`,
      '',
      `**Erros.** ${ficha.erros}`,
      '',
    ].join('\n');
  }
}
