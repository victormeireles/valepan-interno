import { extractCalendarDate } from '@/lib/utils/date-utils';
import type {
  FatorOrdem,
  LancamentoBruto,
  OpcaoFiltro,
  OrdemContexto,
  PerdaBruta,
} from '@/domain/evolucao-producao/evolucao-tipos';

export type ProdutoResumo = {
  id: string;
  nome: string;
  ativo: boolean;
  familiaId: string | null;
  familiaNome: string;
};

export type OrdemLinha = {
  id: string;
  data: string;
  produtoId: string;
  planejamento: number;
  fator: FatorOrdem;
  fermentacaoFinalizada: boolean;
  fornoFinalizada: boolean;
};

const SELECT_ETAPA = 'id, ordem_producao_id, assadeiras, unidades, produzido_em';
const SELECT_EMB =
  'id, ordem_producao_id, produto_id, caixas, pacotes, unidades, kg, produzido_em';
const SELECT_ORDEM =
  'id, data_producao, produto_id, assadeiras, unidades, caixas, pacotes, ordem_planejamento, fermentacao_finalizada, forno_finalizada';

export const EVOLUCAO_SELECT = { etapa: SELECT_ETAPA, embalagem: SELECT_EMB, ordem: SELECT_ORDEM };

export function mapearProduto(row: Record<string, unknown>): ProdutoResumo {
  const familia = unwrap(row.produto_familias) as { nome_exibicao?: string } | null;
  return {
    id: String(row.id),
    nome: String(row.nome ?? 'Sem nome'),
    ativo: row.ativo !== false,
    familiaId: row.produto_familia_id ? String(row.produto_familia_id) : null,
    familiaNome: familia?.nome_exibicao ?? '',
  };
}

export function mapearOrdem(row: Record<string, unknown>): OrdemLinha {
  return {
    id: String(row.id),
    data: extractCalendarDate(row.data_producao) || String(row.data_producao ?? ''),
    produtoId: String(row.produto_id),
    planejamento: Number(row.ordem_planejamento) || 0,
    fator: {
      unidades: Number(row.unidades) || 0,
      assadeiras: Number(row.assadeiras) || 0,
      caixas: Number(row.caixas) || 0,
      pacotes: Number(row.pacotes) || 0,
    },
    fermentacaoFinalizada: row.fermentacao_finalizada === true,
    fornoFinalizada: row.forno_finalizada === true,
  };
}

export function mapearPerda(row: Record<string, unknown>): PerdaBruta {
  const etapa = row.etapa === 'forno' || row.etapa === 'embalagem' ? row.etapa : 'fermentacao';
  return {
    etapa,
    data: extractCalendarDate(row.data) || String(row.data ?? ''),
    produtoId: row.produto_id ? String(row.produto_id) : null,
    quantidade: Number(row.quantidade) || 0,
  };
}

export function paraContexto(ordem: OrdemLinha, produto: ProdutoResumo | undefined): OrdemContexto {
  const nome = produto?.nome ?? 'Produto sem cadastro';
  return {
    id: ordem.id,
    data: ordem.data,
    produtoId: ordem.produtoId,
    familiaId: produto?.familiaId ?? null,
    produtoNome: nome,
    familiaNome: produto?.familiaNome ?? '',
    rotulo: `#${ordem.planejamento} · ${nome}`,
    fator: ordem.fator,
    fermentacaoFinalizada: ordem.fermentacaoFinalizada,
    fornoFinalizada: ordem.fornoFinalizada,
  };
}

export function loteEtapa(
  row: Record<string, unknown>,
  etapa: 'boleado' | 'assado',
  ordens: Map<string, OrdemLinha>,
  produtos: Map<string, ProdutoResumo>,
): LancamentoBruto | null {
  const ordem = ordens.get(String(row.ordem_producao_id ?? ''));
  const produto = ordem ? produtos.get(ordem.produtoId) : undefined;
  return {
    id: String(row.id),
    etapa,
    produzidoEm: String(row.produzido_em ?? ''),
    ordemId: ordem?.id ?? (row.ordem_producao_id ? String(row.ordem_producao_id) : null),
    dataOrigem: ordem?.data ?? null,
    produtoOrdemId: ordem?.produtoId ?? null,
    produtoLancamentoId: ordem?.produtoId ?? null,
    familiaOrdemId: produto?.familiaId ?? null,
    familiaLancamentoId: produto?.familiaId ?? null,
    produtoNome: produto?.nome ?? 'Sem produto',
    familiaNome: produto?.familiaNome ?? '',
    ordemRotulo: ordem ? `#${ordem.planejamento} · ${produto?.nome ?? 'Sem produto'}` : 'Sem ordem',
    latas: Number(row.assadeiras) || 0,
    caixas: 0,
    pacotes: 0,
    unidades: Number(row.unidades) || 0,
    kg: 0,
    fator: ordem?.fator ?? null,
    mesmoProdutoDaOrdem: true,
  };
}

export function loteEmbalagem(
  row: Record<string, unknown>,
  ordens: Map<string, OrdemLinha>,
  produtos: Map<string, ProdutoResumo>,
): LancamentoBruto {
  const ordem = row.ordem_producao_id ? ordens.get(String(row.ordem_producao_id)) : undefined;
  const produtoLancado = produtos.get(String(row.produto_id ?? ''));
  const produtoOrdem = ordem ? produtos.get(ordem.produtoId) : undefined;
  const mesmoProduto = Boolean(ordem && produtoLancado && ordem.produtoId === produtoLancado.id);
  return {
    id: String(row.id),
    etapa: 'embalado',
    produzidoEm: String(row.produzido_em ?? ''),
    ordemId: ordem?.id ?? null,
    dataOrigem: ordem?.data ?? null,
    produtoOrdemId: ordem?.produtoId ?? null,
    produtoLancamentoId: produtoLancado?.id ?? (row.produto_id ? String(row.produto_id) : null),
    familiaOrdemId: produtoOrdem?.familiaId ?? null,
    familiaLancamentoId: produtoLancado?.familiaId ?? null,
    produtoNome: produtoLancado?.nome ?? 'Sem produto',
    familiaNome: produtoLancado?.familiaNome ?? '',
    ordemRotulo: ordem
      ? `#${ordem.planejamento} · ${produtoOrdem?.nome ?? 'Sem produto'}`
      : 'Sem ordem',
    latas: 0,
    caixas: Number(row.caixas) || 0,
    pacotes: Number(row.pacotes) || 0,
    unidades: Number(row.unidades) || 0,
    kg: Number(row.kg) || 0,
    fator: mesmoProduto ? (ordem?.fator ?? null) : null,
    mesmoProdutoDaOrdem: mesmoProduto,
  };
}

export function opcoesDe(produtos: ProdutoResumo[]): {
  familias: { id: string; nome: string }[];
  produtos: OpcaoFiltro[];
} {
  const familias = new Map<string, string>();
  const ativos: OpcaoFiltro[] = [];
  for (const produto of produtos) {
    if (produto.familiaId && produto.familiaNome) familias.set(produto.familiaId, produto.familiaNome);
    if (!produto.ativo) continue;
    ativos.push({ id: produto.id, nome: produto.nome, familiaId: produto.familiaId });
  }
  return {
    familias: [...familias.entries()]
      .map(([id, nome]) => ({ id, nome }))
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    produtos: ativos.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  };
}

function unwrap(value: unknown): unknown {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}
