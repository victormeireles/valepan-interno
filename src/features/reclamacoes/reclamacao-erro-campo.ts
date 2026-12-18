import {
  FABRICACAO_ANO_INVALIDO,
  FABRICACAO_AUSENTE,
  FABRICACAO_FUTURA,
  PROBLEMA_ANO_INVALIDO,
  PROBLEMA_ANTES_DA_FABRICACAO,
  PROBLEMA_AUSENTE,
  PROBLEMA_FUTURO,
} from '@/domain/reclamacoes/reclamacao-datas-regra';
import { RECLAMACAO_QUANTIDADE_INVALIDA } from '@/domain/reclamacoes/reclamacao-unidade';

const CAMPO_POR_ERRO: Record<string, string> = {
  'Descreva o problema.': 'observacao',
  'Informe pacotes ou caixas.': 'quantidade',
  [RECLAMACAO_QUANTIDADE_INVALIDA]: 'quantidade',
  [FABRICACAO_AUSENTE]: 'dataFabricacao',
  [FABRICACAO_ANO_INVALIDO]: 'dataFabricacao',
  [FABRICACAO_FUTURA]: 'dataFabricacao',
  [PROBLEMA_AUSENTE]: 'dataProblema',
  [PROBLEMA_ANO_INVALIDO]: 'dataProblema',
  [PROBLEMA_FUTURO]: 'dataProblema',
  [PROBLEMA_ANTES_DA_FABRICACAO]: 'dataProblema',
};

export function campoDoErroReclamacao(mensagem: string): string | null {
  return CAMPO_POR_ERRO[mensagem] ?? null;
}
