import type { ListColumnHeaderItem } from '@/components/ui/ListColumnHeader';
import type { ReclamacaoBaseData } from '@/domain/reclamacoes/reclamacao-painel-types';

export const RECLAMACAO_COL_CATEGORIA = '9rem';
export const RECLAMACAO_COL_QUANTIDADE = '6.5rem';
export const RECLAMACAO_COL_PROBLEMA = '6.5rem';
export const RECLAMACAO_COL_FABRICACAO = '7.25rem';
export const RECLAMACAO_COL_DIA = '12rem';
export const RECLAMACAO_COL_OBS = '3.25rem';
export const RECLAMACAO_COL_FOTO = '3.25rem';

export function reclamacaoListHeaders(
  base: ReclamacaoBaseData,
  comDia: boolean,
): ListColumnHeaderItem[] {
  const fabricacao = { label: 'Fabricação', width: RECLAMACAO_COL_FABRICACAO };
  const problema = { label: 'Problema', width: RECLAMACAO_COL_PROBLEMA };
  return [
    { label: 'Categoria', width: RECLAMACAO_COL_CATEGORIA, align: 'left' },
    { label: 'Qtd', width: RECLAMACAO_COL_QUANTIDADE },
    ...(base === 'fabricacao' ? [fabricacao, problema] : [problema, fabricacao]),
    ...(comDia
      ? [{ label: 'No dia da fabricação', width: RECLAMACAO_COL_DIA, align: 'left' as const }]
      : []),
    { label: 'Obs.', width: RECLAMACAO_COL_OBS },
    { label: 'Foto', width: RECLAMACAO_COL_FOTO },
  ];
}
