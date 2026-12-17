import {
  FluxoFilasLoteSaldo,
  type FluxoFilaLoteRestante,
} from '@/domain/fluxo-processo/filas/fluxo-filas-lote-saldo';
import type {
  AssadeiraLocalizacaoPrazos,
  AssadeiraLote,
  AssadeiraOp,
  AssadeiraOpSaldo,
} from './assadeiras-localizacao-types';

const MINUTO_MS = 60_000;
const HORA_MS = 60 * MINUTO_MS;

/**
 * Descobre onde estão as assadeiras de uma OP. A etapa seguinte baixa a
 * anterior (lote mais antigo primeiro) e a etapa finalizada libera o resto.
 */
export class AssadeiraOpSaldoCalculator {
  constructor(
    private readonly prazos: AssadeiraLocalizacaoPrazos,
    private readonly loteSaldo = new FluxoFilasLoteSaldo(),
  ) {}

  calcular(op: AssadeiraOp, agoraMs: number): AssadeiraOpSaldo {
    // Embalar prova que assou, mesmo quando o forno não foi lançado.
    const assadas = Math.max(somar(op.forno), op.embaladas);
    const noForno = separarPorPrazo(
      op.fornoFinalizada ? [] : this.restantes(op.fermentacao, assadas),
      agoraMs - this.prazos.fornoHoras * HORA_MS,
      agoraMs - this.prazos.fermentacaoMin * MINUTO_MS,
    );
    const naEmbalagem = separarPorPrazo(
      op.embalagemFinalizada ? [] : this.restantes(op.forno, op.embaladas),
      agoraMs - this.prazoEmbalagemMs(op),
      agoraMs - this.prazos.resfriamentoMin * MINUTO_MS,
    );
    return {
      aguardandoForno: noForno.dentro,
      prontasParaAssar: noForno.prontas,
      aguardandoEmbalagem: naEmbalagem.dentro,
      prontasParaEmbalar: naEmbalagem.prontas,
      fornoSemBaixa: noForno.fora,
      embalagemSemBaixa: op.lancaEmbalagem ? naEmbalagem.fora : 0,
    };
  }

  private prazoEmbalagemMs(op: AssadeiraOp): number {
    return op.lancaEmbalagem
      ? this.prazos.embalagemHoras * HORA_MS
      : this.prazos.resfriamentoMin * MINUTO_MS;
  }

  private restantes(lotes: AssadeiraLote[], baixadas: number): FluxoFilaLoteRestante[] {
    return this.loteSaldo.restantes(
      lotes.map((lote) => ({ produzidoEm: lote.produzidoEm, unidades: lote.assadeiras })),
      baixadas,
    );
  }
}

function somar(lotes: AssadeiraLote[]): number {
  return lotes.reduce((total, lote) => total + lote.assadeiras, 0);
}

function separarPorPrazo(
  lotes: FluxoFilaLoteRestante[],
  limiteMs: number,
  prontoAteMs: number,
): { dentro: number; prontas: number; fora: number } {
  let dentro = 0;
  let prontas = 0;
  let fora = 0;
  for (const lote of lotes) {
    const saiuMs = Date.parse(lote.produzidoEm);
    if (saiuMs < limiteMs) {
      fora += lote.volumeUn;
      continue;
    }
    dentro += lote.volumeUn;
    if (saiuMs <= prontoAteMs) prontas += lote.volumeUn;
  }
  return {
    dentro: Math.round(dentro),
    prontas: Math.round(prontas),
    fora: Math.round(fora),
  };
}
