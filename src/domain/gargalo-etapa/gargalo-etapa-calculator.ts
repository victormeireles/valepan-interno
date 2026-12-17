import type {
  AssadeiraLote,
  AssadeiraOp,
} from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import { FluxoFilasLoteSaldo } from '@/domain/fluxo-processo/filas/fluxo-filas-lote-saldo';
import type {
  GargaloEtapaId,
  GargaloEtapaPrazos,
  GargaloEtapaResumo,
} from './gargalo-etapa-types';

const MINUTO_MS = 60_000;
const HORA_MS = 60 * MINUTO_MS;

/**
 * Conta as latas paradas antes da etapa, só em OPs abertas. O que a etapa já
 * fez baixa os lotes da anterior, do mais antigo para o mais novo.
 */
export class GargaloEtapaCalculator {
  constructor(private readonly loteSaldo = new FluxoFilasLoteSaldo()) {}

  calcular(
    etapa: GargaloEtapaId,
    ops: readonly AssadeiraOp[],
    prazos: GargaloEtapaPrazos,
    agoraMs: number,
  ): GargaloEtapaResumo {
    const inicioMs = agoraMs - prazos.maximoHoras * HORA_MS;
    const prontoAteMs = agoraMs - prazos.prontoMin * MINUTO_MS;
    let esperando = 0;
    let prontas = 0;
    for (const op of ops) {
      if (!this.aberta(etapa, op)) continue;
      for (const lote of this.restantes(etapa, op)) {
        const saiuMs = Date.parse(lote.produzidoEm);
        if (saiuMs < inicioMs) continue;
        esperando += lote.volumeUn;
        if (saiuMs <= prontoAteMs) prontas += lote.volumeUn;
      }
    }
    return {
      etapa,
      esperandoLt: Math.round(esperando),
      prontasLt: Math.round(prontas),
      prazos,
    };
  }

  /** Só entram categorias que lançam embalagem, como no resto do painel. */
  private aberta(etapa: GargaloEtapaId, op: AssadeiraOp): boolean {
    if (!op.lancaEmbalagem || op.embalagemFinalizada) return false;
    return etapa === 'embalagem' || !op.fornoFinalizada;
  }

  private restantes(etapa: GargaloEtapaId, op: AssadeiraOp) {
    const anteriores = etapa === 'forno' ? op.fermentacao : op.forno;
    // Embalar prova que assou, mesmo quando o forno não foi lançado.
    const feitas =
      etapa === 'forno' ? Math.max(somar(op.forno), op.embaladas) : op.embaladas;
    return this.loteSaldo.restantes(
      anteriores.map((lote) => ({
        produzidoEm: lote.produzidoEm,
        unidades: lote.assadeiras,
      })),
      feitas,
    );
  }
}

function somar(lotes: readonly AssadeiraLote[]): number {
  return lotes.reduce((total, lote) => total + lote.assadeiras, 0);
}
