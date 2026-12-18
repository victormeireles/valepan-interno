import { hojeSaoPauloIso } from '@/domain/insumos/insumo-compra-data-offset';
import { validarReclamacaoDatas } from './reclamacao-datas-regra';
import { assertLimiteFotos } from './reclamacao-fotos-limite';
import {
  assertObservacaoCategoria,
  normalizarObservacao,
} from './reclamacao-observacao';
import { assertReclamacaoQuantidade } from './reclamacao-unidade';

export type ReclamacaoSaveInput = {
  clienteId: string;
  produtoId: string;
  categoriaId: string;
  exigeObservacao: boolean;
  observacao: string | null | undefined;
  dataFabricacao: string;
  dataProblema: string;
  quantidade: number | null;
  unidade: string;
  fotosCount: number;
};

export type ReclamacaoWritePayload = Omit<ReclamacaoSaveInput, 'fotosCount'>;

function idOk(value: string): boolean {
  return value.trim().length > 0;
}

export function validarReclamacaoSave(
  input: ReclamacaoSaveInput,
  hoje: string = hojeSaoPauloIso(),
): string | null {
  if (!idOk(input.clienteId)) return 'Informe o cliente.';
  if (!idOk(input.produtoId)) return 'Informe o produto.';
  if (!idOk(input.categoriaId)) return 'Informe a categoria.';
  const datas = validarReclamacaoDatas(input, hoje);
  if (datas) return datas;
  const qtd = assertReclamacaoQuantidade(input.quantidade, input.unidade);
  if (qtd) return qtd;
  const obs = normalizarObservacao(input.observacao);
  const obsErr = assertObservacaoCategoria(input.exigeObservacao, obs);
  if (obsErr) return obsErr;
  return assertLimiteFotos(input.fotosCount);
}
