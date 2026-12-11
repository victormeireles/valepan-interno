import { getBrazilCalendarDateTimeFromInstant } from '@/lib/utils/date-utils';
import { medidasDoLancamento } from './medida-equivalente';
import { PaesEquivalentes } from './paes-equivalentes';
import type { LancamentoBruto, LancamentoNormalizado } from './evolucao-tipos';

export class LancamentoNormalizador {
  constructor(private readonly conversores = new PaesEquivalentes()) {}

  normalizar(brutos: LancamentoBruto[]): LancamentoNormalizado[] {
    return brutos.flatMap((bruto) => this.um(bruto));
  }

  private um(bruto: LancamentoBruto): LancamentoNormalizado[] {
    const civil = civilDe(bruto.produzidoEm);
    if (!civil) return [];
    const convertido = this.conversores.converter(bruto);
    return [
      {
        id: bruto.id,
        etapa: bruto.etapa,
        dataCivil: civil.data,
        minutos: civil.minutos,
        ordemId: bruto.ordemId,
        dataOrigem: bruto.dataOrigem,
        produtoOrdemId: bruto.produtoOrdemId,
        produtoLancamentoId: bruto.produtoLancamentoId,
        familiaOrdemId: bruto.familiaOrdemId,
        familiaLancamentoId: bruto.familiaLancamentoId,
        produtoNome: bruto.produtoNome,
        familiaNome: bruto.familiaNome,
        ordemRotulo: bruto.ordemRotulo,
        paes: convertido.paes,
        fora: convertido.fora,
        contado: convertido.contado,
        medidas: medidasDoLancamento(bruto, convertido.paes),
      },
    ];
  }
}

function civilDe(iso: string): { data: string; minutos: number } | null {
  const instante = new Date(iso);
  if (Number.isNaN(instante.getTime())) return null;
  const civil = getBrazilCalendarDateTimeFromInstant(instante);
  return { data: civil.dateISO, minutos: civil.hour * 60 + civil.minute };
}
