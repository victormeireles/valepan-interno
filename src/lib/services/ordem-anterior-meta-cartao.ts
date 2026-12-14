import { deriveQuantidadesFromAssadeiras } from '@/domain/producao/ordem-derivados';
import {
  resolveMetaEfetiva,
  type AssadeiraMetaContext,
} from '@/domain/producao-etapa/etapa-meta-referencia-resolver';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';

export type UnidadeCartaoEmbalagem = 'cx' | 'pct' | 'un' | 'kg';

export function metaFornoDoCartao(ordem: OrdemProducaoRecord): number {
  return resolveMetaEfetiva('forno', ordem);
}

export function metaEmbalagemDoCartao(
  ordem: OrdemProducaoRecord,
  assadeiraCtx: AssadeiraMetaContext | null,
  unidade: UnidadeCartaoEmbalagem,
  metaDaExibicao: number,
): number {
  if (unidade === 'cx') {
    return resolveMetaEfetiva('embalagem', ordem, assadeiraCtx ?? undefined);
  }
  return metaConfirmadaNaUnidade(ordem, assadeiraCtx, unidade) ?? metaDaExibicao;
}

function metaConfirmadaNaUnidade(
  ordem: OrdemProducaoRecord,
  assadeiraCtx: AssadeiraMetaContext | null,
  unidade: UnidadeCartaoEmbalagem,
): number | null {
  const latas = ordem.fornoMetaConfirmada ?? ordem.fermentacaoMetaConfirmada;
  if (latas == null) return null;
  if (!assadeiraCtx) return unidade === 'un' ? latas : null;
  return escalarDerivado(latas, assadeiraCtx, unidade);
}

function escalarDerivado(
  latas: number,
  assadeiraCtx: AssadeiraMetaContext,
  unidade: UnidadeCartaoEmbalagem,
): number | null {
  if (unidade !== 'un') return null;
  return deriveQuantidadesFromAssadeiras({
    assadeiras: latas,
    unidadesPorAssadeira: assadeiraCtx.unidadesPorAssadeira,
    boxUnits: assadeiraCtx.boxUnits,
  }).unidades;
}
