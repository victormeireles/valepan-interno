import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import { textoCampoQuantidade } from '@/domain/producao-perda/producao-perda-quantidade';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';

export type ProdutoSelecionado = { id: string; nome: string };

export type PerdaFormularioValores = {
  data: string;
  turnoId: string;
  produto: ProdutoSelecionado | null;
  quantidade: string;
  observacao: string;
  foto: File | null;
};

export type PerdaFormularioContexto = {
  etapa: ProducaoPerdaEtapa;
  editando: boolean;
  semTurnos: boolean;
  avisoSetor: string | null;
};

export function usaProduto(etapa: ProducaoPerdaEtapa): boolean {
  return etapa !== 'embalagem';
}

export function valoresIniciaisDaPerda(
  etapa: ProducaoPerdaEtapa,
  hoje: string,
  perda: ProducaoPerdaRegistro | null,
): PerdaFormularioValores {
  if (!perda) {
    return { data: hoje, turnoId: '', produto: null, quantidade: '', observacao: '', foto: null };
  }
  const produto =
    usaProduto(etapa) && perda.produtoId
      ? { id: perda.produtoId, nome: perda.produtoNome ?? '' }
      : null;
  return {
    data: perda.data,
    turnoId: perda.turnoId,
    produto,
    quantidade: textoCampoQuantidade(etapa, perda.quantidade),
    observacao: perda.observacao ?? '',
    foto: null,
  };
}

export function podeSalvarPerda(
  contexto: PerdaFormularioContexto,
  valores: PerdaFormularioValores,
): boolean {
  if (contexto.avisoSetor !== null || contexto.semTurnos) return false;
  if (!valores.data || !valores.turnoId || valores.quantidade.trim() === '') return false;
  if (usaProduto(contexto.etapa) && !valores.produto) return false;
  if (!contexto.editando && !valores.foto) return false;
  return true;
}

export type EntradaFormDataPerda = {
  etapa: ProducaoPerdaEtapa;
  id: string | null;
  valores: PerdaFormularioValores;
  filtroInicio: string;
  filtroFim: string;
};

export function montarFormDataPerda(entrada: EntradaFormDataPerda): FormData {
  const { valores } = entrada;
  const formData = new FormData();
  formData.set('etapa', entrada.etapa);
  formData.set('id', entrada.id ?? '');
  formData.set('data', valores.data);
  formData.set('turnoId', valores.turnoId);
  formData.set('produtoId', usaProduto(entrada.etapa) ? (valores.produto?.id ?? '') : '');
  formData.set('quantidade', valores.quantidade.trim());
  formData.set('observacao', valores.observacao);
  formData.set('filtroInicio', entrada.filtroInicio);
  formData.set('filtroFim', entrada.filtroFim);
  if (valores.foto) formData.set('foto', valores.foto);
  return formData;
}
