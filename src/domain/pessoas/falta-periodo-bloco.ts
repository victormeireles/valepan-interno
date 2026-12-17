import { extractCalendarDate, formatISODateBr } from '@/lib/utils/date-utils';
import { CalendarioDiaUtil } from './calendario-dia-util';
import { FaltaDatasRotulo } from './falta-datas-rotulo';
import { FaltaPeriodoMarca } from './falta-periodo-marca';

export type FaltaDiaBloco = {
  id: string;
  data: string;
  classificacao: string;
  medida: string | null;
  justificativa: string | null;
  temAnexo: boolean;
  suspensaoDias?: number | null;
  suspensaoInicio?: string | null;
};

export type FaltaBloco = {
  chave: string;
  rotulo: string;
  dias: FaltaDiaBloco[];
};

export class FaltaPeriodoBloco {
  constructor(
    private readonly calendario = new CalendarioDiaUtil(),
    private readonly marcas = new FaltaPeriodoMarca(),
    private readonly rotulos = new FaltaDatasRotulo(),
  ) {}

  montar(dias: FaltaDiaBloco[]): FaltaBloco[] {
    return this.agrupar(this.normalizar(dias))
      .map((grupo) => this.bloco(grupo))
      .sort((esquerda, direita) => this.fim(direita).localeCompare(this.fim(esquerda)));
  }

  private normalizar(dias: FaltaDiaBloco[]): FaltaDiaBloco[] {
    return dias
      .map((dia) => ({ ...dia, data: extractCalendarDate(dia.data) }))
      .filter((dia) => dia.data && this.calendario.contaComoFalta(dia.data))
      .sort((esquerda, direita) => esquerda.data.localeCompare(direita.data) || esquerda.id.localeCompare(direita.id));
  }

  private agrupar(dias: FaltaDiaBloco[]): FaltaDiaBloco[][] {
    const grupos: FaltaDiaBloco[][] = [];
    for (const dia of dias) {
      const atual = grupos[grupos.length - 1];
      const ultimo = atual?.[atual.length - 1];
      if (!atual || !ultimo || !this.segue(ultimo, dia)) {
        grupos.push([dia]);
        continue;
      }
      atual.push(dia);
    }
    return grupos;
  }

  private segue(anterior: FaltaDiaBloco, proximo: FaltaDiaBloco): boolean {
    return this.marcas.marca(anterior) === this.marcas.marca(proximo)
      && this.diaSuspenso(anterior) === this.diaSuspenso(proximo)
      && this.calendario.proximoUtil(anterior.data) >= proximo.data;
  }

  /** A falta que gerou a suspensão e os dias suspensos têm a mesma marca, mas são editados à parte. */
  private diaSuspenso(dia: FaltaDiaBloco): boolean {
    return dia.classificacao === 'suspensao';
  }

  private bloco(grupo: FaltaDiaBloco[]): FaltaBloco {
    return {
      chave: grupo.map((dia) => dia.id).join(':'),
      rotulo: this.rotulo(grupo.map((dia) => dia.data)),
      dias: grupo,
    };
  }

  private rotulo(datas: string[]): string {
    const inicio = datas[0] ?? '';
    const fim = datas[datas.length - 1] ?? '';
    if (!inicio || inicio === fim) return formatISODateBr(inicio);
    if (inicio.slice(0, 4) === fim.slice(0, 4)) {
      return `${this.rotulos.listar(datas)[0] ?? ''}/${fim.slice(0, 4)}`;
    }
    return `${formatISODateBr(inicio)}–${formatISODateBr(fim)}`;
  }

  private fim(bloco: FaltaBloco): string {
    return bloco.dias[bloco.dias.length - 1]?.data ?? '';
  }
}
