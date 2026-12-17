import { formatISODateBrNoYear } from '@/lib/utils/date-utils';
import { CalendarioDiaUtil } from './calendario-dia-util';

/** O que a tela envia: texto do formulário, ainda sem validar. */
export type SuspensaoEntrada = { dias: string; inicio: string };

export type SuspensaoPedido = { dias: number; inicio: string };

/** Dias de trabalho em que a pessoa fica suspensa depois da falta. */
export class SuspensaoPeriodo {
  static readonly maximoDias = 30;

  constructor(private readonly calendario = new CalendarioDiaUtil()) {}

  ler(entrada: SuspensaoEntrada | undefined, ultimaFalta: string): SuspensaoPedido | null {
    const dias = this.lerDias(entrada);
    if (dias === null) return null;
    const inicio = entrada?.inicio || this.inicioPadrao(ultimaFalta);
    this.exigirInicio(inicio);
    if (inicio <= ultimaFalta) throw new Error('A suspensão precisa começar depois da falta.');
    return { dias, inicio };
  }

  /** Suspensão sem falta que a gerou: o início não tem sugestão e precisa ser informado. */
  lerAvulsa(entrada: SuspensaoEntrada | undefined): SuspensaoPedido | null {
    const dias = this.lerDias(entrada);
    if (dias === null) return null;
    const inicio = entrada?.inicio ?? '';
    this.exigirInicio(inicio);
    return { dias, inicio };
  }

  diasValidos(dias: number): boolean {
    return Number.isInteger(dias) && dias >= 1 && dias <= SuspensaoPeriodo.maximoDias;
  }

  inicioPadrao(ultimaFalta: string): string {
    return this.calendario.proximoUtil(ultimaFalta);
  }

  datas(pedido: SuspensaoPedido): string[] {
    const datas: string[] = [];
    let cursor = this.calendario.ehUtil(pedido.inicio) ? pedido.inicio : this.calendario.proximoUtil(pedido.inicio);
    while (datas.length < pedido.dias) {
      datas.push(cursor);
      cursor = this.calendario.proximoUtil(cursor);
    }
    return datas;
  }

  resumo(pedido: SuspensaoPedido): string {
    const datas = this.datas(pedido);
    const ultima = datas[datas.length - 1] ?? pedido.inicio;
    const primeira = formatISODateBrNoYear(datas[0] ?? pedido.inicio);
    const periodo = datas.length === 1 ? `em ${primeira}` : `de ${primeira} a ${formatISODateBrNoYear(ultima)}`;
    return `Suspensão ${periodo}. Volta em ${formatISODateBrNoYear(this.calendario.proximoUtil(ultima))}.`;
  }

  private lerDias(entrada: SuspensaoEntrada | undefined): number | null {
    const texto = entrada?.dias.trim() ?? '';
    if (!texto) return null;
    const dias = Number(texto);
    if (!this.diasValidos(dias)) {
      throw new Error(`Informe de 1 a ${SuspensaoPeriodo.maximoDias} dias de suspensão, sem fração.`);
    }
    return dias;
  }

  private exigirInicio(inicio: string): void {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(inicio)) throw new Error('Informe o início da suspensão.');
  }
}
