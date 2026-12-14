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
  const confirmada = ordem.fornoMetaConfirmada ?? ordem.fermentacaoMetaConfirmada;
  if (confirmada == null) return metaDaExibicao;
  if (!assadeiraCtx) return unidade === 'un' ? confirmada : metaDaExibicao;
  return resolveMetaEfetiva('embalagem', ordem, assadeiraCtx);
}
