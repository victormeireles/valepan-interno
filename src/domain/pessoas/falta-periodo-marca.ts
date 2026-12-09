import { CalendarioDiaUtil } from './calendario-dia-util';
import { FaltaDatasRotulo } from './falta-datas-rotulo';
import type { MedidaFalta } from './falta-medida';

export type MarcaPeriodo = MedidaFalta | 'justificada' | 'nenhuma';

export type DiaComMedida = {
  data: string;
  medida: string | null;
  classificacao: string;
  temAnexo?: boolean;
};

export type PeriodoMarcado = {
  rotulo: string;
  marca: MarcaPeriodo;
  anexo: boolean;
};

type DiaMarcado = { data: string; marca: MarcaPeriodo; anexo: boolean };

const PESO: Record<MarcaPeriodo, number> = {
  nenhuma: 0,
  justificada: 1,
  advertencia: 2,
  suspensao: 3,
  justa_causa: 4,
};

const MEDIDAS = new Set<string>(['advertencia', 'suspensao', 'justa_causa']);

export class FaltaPeriodoMarca {
  constructor(
    private readonly calendario = new CalendarioDiaUtil(),
    private readonly rotulos = new FaltaDatasRotulo(),
  ) {}

  listar(dias: DiaComMedida[]): PeriodoMarcado[] {
    return this.agrupar(this.colapsar(dias)).map((grupo) => this.marcar(grupo));
  }

  private colapsar(dias: DiaComMedida[]): DiaMarcado[] {
    const porData = new Map<string, DiaMarcado>();
    for (const dia of dias) {
      const data = dia.data.slice(0, 10);
      if (!data || !this.calendario.contaComoFalta(data)) continue;
      porData.set(data, this.juntar(porData.get(data), dia, data));
    }
    return [...porData.values()].sort((esquerda, direita) => esquerda.data.localeCompare(direita.data));
  }

  private juntar(atual: DiaMarcado | undefined, dia: DiaComMedida, data: string): DiaMarcado {
    return {
      data,
      marca: this.maisGrave(atual?.marca, this.marcaDe(dia)),
      anexo: Boolean(atual?.anexo || dia.temAnexo),
    };
  }

  marca(dia: DiaComMedida): MarcaPeriodo {
    return this.marcaDe(dia);
  }

  private marcaDe(dia: DiaComMedida): MarcaPeriodo {
    if (dia.medida && MEDIDAS.has(dia.medida)) return dia.medida as MarcaPeriodo;
    if (dia.classificacao === 'suspensao') return 'suspensao';
    if (dia.classificacao === 'justificada') return 'justificada';
    return 'nenhuma';
  }

  private maisGrave(atual: MarcaPeriodo | undefined, proxima: MarcaPeriodo): MarcaPeriodo {
    if (!atual || PESO[proxima] > PESO[atual]) return proxima;
    return atual;
  }

  private agrupar(dias: DiaMarcado[]): DiaMarcado[][] {
    const grupos: DiaMarcado[][] = [];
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

  private segue(anterior: DiaMarcado, proximo: DiaMarcado): boolean {
    return anterior.marca === proximo.marca && this.calendario.proximoUtil(anterior.data) >= proximo.data;
  }

  private marcar(grupo: DiaMarcado[]): PeriodoMarcado {
    return {
      rotulo: this.rotulos.listar(grupo.map((dia) => dia.data))[0] ?? '',
      marca: grupo[0]?.marca ?? 'nenhuma',
      anexo: grupo.some((dia) => dia.anexo),
    };
  }
}
