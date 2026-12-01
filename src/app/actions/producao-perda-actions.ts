'use server';

import type {
  ProducaoPerdaProdutoOpcao,
  ProducaoPerdaRegistro,
  ProducaoPerdaTurnoOpcao,
} from '@/data/producao-perda/ProducaoPerdaRepository';
import { mensagemSucessoPerda } from '@/domain/producao-perda/producao-perda-mensagens';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import { auth } from '@/lib/auth';
import type { InternoModuloId } from '@/lib/auth/interno-modulos-catalog';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import {
  producaoPerdaRepository,
  producaoPerdaService,
} from '@/lib/services/producao-perda-service-factory';
import type { ResultadoGravarPerda } from '@/lib/services/producao-perda-service';
import { getTodayISOInBrazilTimezone } from '@/lib/utils/date-utils';

const MENSAGEM_ETAPA_INVALIDA = 'Etapa inválida.';
const MENSAGEM_ERRO_SALVAR = 'Erro ao salvar a perda.';
const MENSAGEM_ERRO_REMOVER = 'Erro ao remover a perda.';

const MODULO_POR_ETAPA: Record<ProducaoPerdaEtapa, InternoModuloId> = {
  fermentacao: 'interno_fermentacao',
  forno: 'interno_forno',
  embalagem: 'interno_embalagem',
};

export type ResultadoSalvarPerda =
  | (Extract<ResultadoGravarPerda, { ok: true }> & { mensagem: string })
  | Extract<ResultadoGravarPerda, { ok: false }>;

export type ResultadoRemoverPerdaAction =
  | { ok: true; mensagem: 'Perda removida.' }
  | { ok: false; mensagem: string };

export type TurnosDaPerda = { mensagem: string | null; turnos: ProducaoPerdaTurnoOpcao[] };

function moduloDaEtapa(etapa: unknown): InternoModuloId | null {
  if (typeof etapa !== 'string' || !Object.hasOwn(MODULO_POR_ETAPA, etapa)) {
    return null;
  }
  return MODULO_POR_ETAPA[etapa as ProducaoPerdaEtapa];
}

async function exigirEditarDaEtapa(etapa: ProducaoPerdaEtapa): Promise<void> {
  const modulo = moduloDaEtapa(etapa);
  if (!modulo) throw new Error(MENSAGEM_ETAPA_INVALIDA);
  await requireInternoModulo(modulo, 'editar');
}

function textoDoCampo(formData: FormData, campo: string): string {
  const valor = formData.get(campo);
  return typeof valor === 'string' ? valor : '';
}

async function lerFotoNova(formData: FormData) {
  const foto = formData.get('foto');
  if (!(foto instanceof File) || foto.size === 0) return null;
  return { bytes: Buffer.from(await foto.arrayBuffer()), mimeType: foto.type };
}

export async function listarPerdas(
  etapa: ProducaoPerdaEtapa,
  inicio: string,
  fim: string,
): Promise<ProducaoPerdaRegistro[]> {
  await exigirEditarDaEtapa(etapa);
  return producaoPerdaRepository.listar(etapa, inicio, fim);
}

export async function carregarTurnosPerda(etapa: ProducaoPerdaEtapa): Promise<TurnosDaPerda> {
  await exigirEditarDaEtapa(etapa);
  const resultado = await producaoPerdaRepository.turnosDoSetor(etapa);
  if (!resultado.ok) return { mensagem: resultado.mensagem, turnos: [] };
  return { mensagem: null, turnos: resultado.turnos };
}

export async function buscarProdutosPerda(
  etapa: ProducaoPerdaEtapa,
  termo: string,
): Promise<ProducaoPerdaProdutoOpcao[]> {
  await exigirEditarDaEtapa(etapa);
  if (etapa === 'embalagem') return [];
  return producaoPerdaRepository.buscarProdutos(termo);
}

export async function salvarPerda(formData: FormData): Promise<ResultadoSalvarPerda> {
  const etapa = textoDoCampo(formData, 'etapa');
  const modulo = moduloDaEtapa(etapa);
  if (!modulo) return { ok: false, mensagem: MENSAGEM_ERRO_SALVAR };
  await requireInternoModulo(modulo, 'editar');

  const id = textoDoCampo(formData, 'id');
  const comando = {
    etapa: etapa as ProducaoPerdaEtapa,
    data: textoDoCampo(formData, 'data'),
    hoje: getTodayISOInBrazilTimezone(),
    turnoId: textoDoCampo(formData, 'turnoId'),
    produtoId: textoDoCampo(formData, 'produtoId') || null,
    quantidadeTexto: textoDoCampo(formData, 'quantidade'),
    observacao: textoDoCampo(formData, 'observacao'),
    fotoNova: await lerFotoNova(formData),
    criadoPor: (await auth())?.user?.id ?? null,
  };
  const resultado = id
    ? await producaoPerdaService.atualizar({ ...comando, id })
    : await producaoPerdaService.criar(comando);
  if (!resultado.ok) return resultado;
  const mensagem = mensagemSucessoPerda(
    resultado.operacao,
    comando.data,
    textoDoCampo(formData, 'filtroInicio'),
    textoDoCampo(formData, 'filtroFim'),
  );
  return { ...resultado, mensagem };
}

export async function removerPerda(
  id: string,
  etapa: ProducaoPerdaEtapa,
): Promise<ResultadoRemoverPerdaAction> {
  const modulo = moduloDaEtapa(etapa);
  if (!modulo) return { ok: false, mensagem: MENSAGEM_ERRO_REMOVER };
  await requireInternoModulo(modulo, 'editar');
  const resultado = await producaoPerdaService.remover(id, etapa);
  if (!resultado.ok) return resultado;
  return { ok: true, mensagem: 'Perda removida.' };
}
