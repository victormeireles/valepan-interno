import { CadastroExibicao } from './cadastro-exibicao';
import { CsvFormulaSeguro } from './csv-formula-seguro';
import type { Regime } from './regime-cadastro';

export type ColaboradorCsvLinha = {
  codigo: string;
  nome: string;
  cpf: string | null;
  situacao: string;
  regime: Regime;
  cnpj: string | null;
  razaoSocial: string | null;
};

const CABECALHO = 'codigo;nome;cpf;situacao;regime;cnpj;razao_social';

export class ColaboradorCsv {
  constructor(
    private readonly celulas = new CsvFormulaSeguro(),
    private readonly exibicao = new CadastroExibicao(),
  ) {}

  /** CPF e CNPJ vão com pontuação: só com dígitos, o Excel lê como número e apaga o zero inicial. */
  gerar(linhas: ColaboradorCsvLinha[]): string {
    const corpo = linhas.map((linha) =>
      this.celulas.linha([
        linha.codigo,
        linha.nome,
        linha.cpf ? this.exibicao.cpf(linha.cpf) : '',
        linha.situacao,
        linha.regime,
        linha.cnpj ? this.exibicao.cnpj(linha.cnpj) : '',
        linha.razaoSocial ?? '',
      ]),
    );
    return [CABECALHO, ...corpo].join('\n');
  }
}
