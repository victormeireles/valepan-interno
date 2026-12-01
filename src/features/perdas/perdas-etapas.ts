import type { InternoModuloId } from '@/lib/auth/interno-modulos-catalog';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';

export const TITULO_POR_ETAPA: Record<ProducaoPerdaEtapa, string> = {
  fermentacao: 'Perdas · Fermentação',
  forno: 'Perdas · Forno',
  embalagem: 'Perdas · Embalagem',
};

export const MODULO_POR_ETAPA: Record<ProducaoPerdaEtapa, InternoModuloId> = {
  fermentacao: 'interno_fermentacao',
  forno: 'interno_forno',
  embalagem: 'interno_embalagem',
};

export const TEXTO_LISTA_VAZIA = 'Nenhuma perda neste período.';
export const TEXTO_PERIODO_INVALIDO = 'Período inválido.';
export const TEXTO_SEM_TURNO_ATIVO = 'Nenhum turno ativo neste setor.';
export const TEXTO_PRODUTO_NAO_ENCONTRADO = 'Nenhum produto encontrado.';
export const TEXTO_ERRO_REMOVER = 'Erro ao remover a perda.';
export const TEXTO_ERRO_CARREGAR = 'Erro ao carregar as perdas.';

export const UNIDADE_POR_ETAPA: Record<ProducaoPerdaEtapa, string> = {
  fermentacao: 'LT',
  forno: 'LT',
  embalagem: 'kg',
};

/** Converte `yyyy-MM-dd` em `dd/MM` sem usar Date local. */
export function formatarDiaMes(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}
