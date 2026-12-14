import { ERRO_LOTE_APOS_REABRIR } from './ordem-anterior-gravacao-embalagem';

export type FalhaEstoqueEmbalagem = {
  status: number;
  error: string;
};

export type RespostaFalhaEstoqueEmbalagem = FalhaEstoqueEmbalagem & {
  origem: 'reabertura' | 'estoque';
};

export function escolherFalhaEstoqueEmbalagem(input: {
  etapaReaberta: boolean;
  loteCompensado: boolean;
  erroEstoque: FalhaEstoqueEmbalagem;
}): RespostaFalhaEstoqueEmbalagem {
  if (input.etapaReaberta && input.loteCompensado) {
    return { origem: 'reabertura', status: 500, error: ERRO_LOTE_APOS_REABRIR };
  }
  return { origem: 'estoque', status: input.erroEstoque.status, error: input.erroEstoque.error };
}
