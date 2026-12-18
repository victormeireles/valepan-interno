import { Card } from '@/components/ui/Card';
import { formatarDataIsoPtBr } from '@/domain/reclamacoes/reclamacao-data';
import type { ProdutoReclamado, ReclamacaoDia } from '@/domain/reclamacoes/reclamacao-dia';
import type { ReclamacaoListItem } from '@/domain/reclamacoes/reclamacao-types';
import ReclamacaoDiaDetalhe from '@/features/reclamacoes/components/ReclamacaoDiaDetalhe';

type Props = {
  dia: ReclamacaoDia;
  itens: ReclamacaoListItem[];
};

function produtosDoDia(itens: ReclamacaoListItem[], data: string): ProdutoReclamado[] {
  const produtos = new Map<string, ProdutoReclamado>();
  for (const item of itens) {
    if (item.dataFabricacao.slice(0, 10) !== data) continue;
    produtos.set(item.produtoId, { id: item.produtoId, nome: item.produtoNome });
  }
  return [...produtos.values()];
}

export default function ReclamacaoDiaResumo({ dia, itens }: Props) {
  return (
    <Card className="mt-4" aria-label="Dia da fabricação">
      <h2 className="mb-3 text-base font-semibold text-text-strong">
        Fabricação de {formatarDataIsoPtBr(dia.data)}
      </h2>
      <ReclamacaoDiaDetalhe dia={dia} reclamados={produtosDoDia(itens, dia.data)} />
    </Card>
  );
}
