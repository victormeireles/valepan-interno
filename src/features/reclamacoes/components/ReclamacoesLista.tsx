'use client';

import OverflowMenu from '@/components/OverflowMenu/OverflowMenu';
import OverflowMenuItem from '@/components/OverflowMenu/OverflowMenuItem';
import { Badge } from '@/components/ui/Badge';
import { ListColumnHeader } from '@/components/ui/ListColumnHeader';
import { ListRow, type ListRowColumn } from '@/components/ui/ListRow';
import { formatarDataIsoPtBr } from '@/domain/reclamacoes/reclamacao-data';
import { normalizarObservacao } from '@/domain/reclamacoes/reclamacao-observacao';
import type { ReclamacaoBaseData } from '@/domain/reclamacoes/reclamacao-painel-types';
import type { ReclamacaoListItem } from '@/domain/reclamacoes/reclamacao-types';
import { formatarReclamacaoQuantidade } from '@/domain/reclamacoes/reclamacao-unidade';
import ReclamacaoDiaCelula from '@/features/reclamacoes/components/ReclamacaoDiaCelula';
import type { ReclamacaoDias } from '@/features/reclamacoes/use-reclamacao-dias';
import { ReclamacaoFotoThumb } from '@/features/reclamacoes/components/ReclamacaoFotoThumb';
import { ReclamacaoObservacaoPreview } from '@/features/reclamacoes/components/ReclamacaoObservacaoPreview';
import {
  RECLAMACAO_COL_CATEGORIA,
  RECLAMACAO_COL_DIA,
  RECLAMACAO_COL_FABRICACAO,
  RECLAMACAO_COL_FOTO,
  RECLAMACAO_COL_OBS,
  RECLAMACAO_COL_PROBLEMA,
  RECLAMACAO_COL_QUANTIDADE,
  reclamacaoListHeaders,
} from '@/features/reclamacoes/components/reclamacoes-list-layout';

type Props = {
  itens: ReclamacaoListItem[];
  base: ReclamacaoBaseData;
  /** Nulo para quem não vê o controle de lotes. */
  dias: ReclamacaoDias | null;
  deletingId: string | null;
  onAbrirDia: (item: ReclamacaoListItem) => void;
  onEdit: (item: ReclamacaoListItem) => void;
  onDelete: (item: ReclamacaoListItem) => void;
};

function DataColuna({ label, isoDate }: { label: string; isoDate: string }) {
  return (
    <span className="flex flex-col items-end leading-tight" title={label}>
      <span className="text-[10px] font-sans font-semibold uppercase tracking-wide text-text-muted md:sr-only">
        {label}
      </span>
      <span>{formatarDataIsoPtBr(isoDate)}</span>
    </span>
  );
}

function colunasDeData(item: ReclamacaoListItem, base: ReclamacaoBaseData): ListRowColumn[] {
  const fabricacao: ListRowColumn = {
    value: <DataColuna label="Fabricação" isoDate={item.dataFabricacao} />,
    width: RECLAMACAO_COL_FABRICACAO,
    emphasize: base === 'fabricacao',
  };
  const problema: ListRowColumn = {
    value: <DataColuna label="Problema" isoDate={item.dataProblema} />,
    width: RECLAMACAO_COL_PROBLEMA,
    emphasize: base === 'problema',
  };
  return base === 'fabricacao' ? [fabricacao, problema] : [problema, fabricacao];
}

export default function ReclamacoesLista({
  itens,
  base,
  dias,
  deletingId,
  onAbrirDia,
  onEdit,
  onDelete,
}: Props) {
  return (
    <div className="overflow-x-auto">
      <div className={dias ? 'min-w-[68rem]' : 'min-w-[56rem]'}>
        <div className="hidden md:block">
          <ListColumnHeader leading="Cliente" columns={reclamacaoListHeaders(base, dias != null)} />
        </div>
        {itens.map((item, index) => {
          const observacao = normalizarObservacao(item.observacao);
          return (
            <ListRow
              key={item.id}
              even={index % 2 === 1}
              title={item.clienteNome}
              subtitle={item.produtoNome}
              onClick={() => onEdit(item)}
              columns={[
                {
                  value: (
                    <Badge tone="accent" className="max-w-full truncate" title={item.categoriaNome}>
                      {item.categoriaNome}
                    </Badge>
                  ),
                  width: RECLAMACAO_COL_CATEGORIA,
                  align: 'left',
                  tabular: false,
                },
                {
                  value: (
                    <span title={item.quantidade == null ? 'Quantidade não informada' : undefined}>
                      {formatarReclamacaoQuantidade(item.quantidade, item.unidade)}
                    </span>
                  ),
                  width: RECLAMACAO_COL_QUANTIDADE,
                  emphasize: true,
                },
                ...colunasDeData(item, base),
                ...(dias
                  ? [
                      {
                        value: (
                          <ReclamacaoDiaCelula
                            dia={dias[item.dataFabricacao.slice(0, 10)]}
                            produtoId={item.produtoId}
                            onAbrir={() => onAbrirDia(item)}
                          />
                        ),
                        width: RECLAMACAO_COL_DIA,
                        align: 'left' as const,
                        tabular: false,
                      },
                    ]
                  : []),
                {
                  value: observacao ? (
                    <ReclamacaoObservacaoPreview observacao={observacao} />
                  ) : (
                    '\u00a0'
                  ),
                  width: RECLAMACAO_COL_OBS,
                  tabular: false,
                },
                {
                  value:
                    item.fotos.length > 0 ? (
                      <ReclamacaoFotoThumb fotos={item.fotos} />
                    ) : (
                      '\u00a0'
                    ),
                  width: RECLAMACAO_COL_FOTO,
                  tabular: false,
                },
              ]}
              menu={
                <OverflowMenu ariaLabel={`Ações para ${item.clienteNome}`} menuWidth={160}>
                  <OverflowMenuItem label="Editar" icon="edit" onClick={() => onEdit(item)} />
                  <OverflowMenuItem
                    label="Excluir"
                    icon="delete"
                    tone="danger"
                    disabled={deletingId === item.id}
                    onClick={() => onDelete(item)}
                  />
                </OverflowMenu>
              }
            />
          );
        })}
      </div>
    </div>
  );
}
