import { CalendarioDiaUtil } from './calendario-dia-util';
import { FaltaLancamento } from './falta-lancamento';

export type EstadoPeriodoEdicao = {
  inicio: string;
  fim: string;
  periodo: boolean;
  dias: string[];
  marcados: string[];
  erro: string;
  faixa: string[];
};

export class FaltaPeriodoEdicao {
  constructor(
    private readonly lancamento = new FaltaLancamento(),
    private readonly calendario = new CalendarioDiaUtil(),
  ) {}

  estadoInicial(datasAtuais: string[]): EstadoPeriodoEdicao {
    const ordenadas = this.ordenar(datasAtuais);
    const inicio = ordenadas[0] ?? '';
    const fim = ordenadas[ordenadas.length - 1] ?? '';
    const periodo = ordenadas.length > 1;
    const faixa = this.faixaSegura(inicio, fim, periodo, ordenadas);
    return {
      inicio,
      fim,
      periodo,
      dias: periodo ? faixa : [],
      marcados: ordenadas,
      erro: '',
      faixa,
    };
  }

  aoMudarInicio(estado: EstadoPeriodoEdicao, inicio: string): EstadoPeriodoEdicao {
    return this.aplicar(estado, inicio, estado.fim, estado.periodo);
  }

  aoMudarFim(estado: EstadoPeriodoEdicao, fim: string): EstadoPeriodoEdicao {
    return this.aplicar(estado, estado.inicio, fim, true);
  }

  aoAlternarPeriodo(estado: EstadoPeriodoEdicao, ligado: boolean): EstadoPeriodoEdicao {
    return this.aplicar(estado, estado.inicio, estado.fim || estado.inicio, ligado);
  }

  aoAlternarDia(estado: EstadoPeriodoEdicao, data: string): EstadoPeriodoEdicao {
    const marcados = estado.marcados.includes(data)
      ? estado.marcados.filter((dia) => dia !== data)
      : [...estado.marcados, data].sort();
    return { ...estado, marcados };
  }

  aoMarcarTodos(estado: EstadoPeriodoEdicao): EstadoPeriodoEdicao {
    return { ...estado, marcados: estado.dias };
  }

  private aplicar(
    estado: EstadoPeriodoEdicao,
    inicio: string,
    fim: string,
    periodo: boolean,
  ): EstadoPeriodoEdicao {
    const base = { ...estado, inicio, fim, periodo };
    if (!periodo) return this.diaUnico(base, inicio);
    if (!inicio || !fim) return { ...base, dias: [], marcados: [], erro: '', faixa: [] };
    try {
      const proximos = this.lancamento.periodo(inicio, fim);
      return {
        ...base,
        dias: proximos,
        marcados: this.remarcar(estado.faixa, estado.marcados, proximos),
        erro: '',
        faixa: proximos,
      };
    } catch (error) {
      return {
        ...base,
        dias: [],
        erro: error instanceof Error ? error.message : 'O período da falta é inválido.',
      };
    }
  }

  private diaUnico(base: EstadoPeriodoEdicao, inicio: string): EstadoPeriodoEdicao {
    if (inicio && !this.calendario.contaComoFalta(inicio)) {
      return { ...base, dias: [], marcados: [], erro: this.calendario.recadoSabado(), faixa: [] };
    }
    const unico = inicio ? [inicio] : [];
    return { ...base, dias: [], marcados: unico, erro: '', faixa: unico };
  }

  private remarcar(faixaAnterior: string[], marcados: string[], proximos: string[]): string[] {
    const conhecidos = new Set(faixaAnterior);
    const entrou = proximos.filter((data) => !conhecidos.has(data));
    const mantidos = marcados.filter((data) => proximos.includes(data));
    return [...mantidos, ...entrou].sort();
  }

  private faixaSegura(inicio: string, fim: string, periodo: boolean, ordenadas: string[]): string[] {
    if (!inicio) return [];
    if (!periodo || inicio === fim) return [inicio];
    try {
      return this.lancamento.periodo(inicio, fim);
    } catch {
      return ordenadas;
    }
  }

  private ordenar(datas: string[]): string[] {
    return [...datas].filter((data) => data && this.calendario.contaComoFalta(data)).sort();
  }
}
