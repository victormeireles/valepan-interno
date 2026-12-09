'use server';

import { ALVO_FABRICA } from '@/domain/manutencao/escopo-manutencao';
import {
  ManutencaoAcesso,
  MODULOS_MANUTENCAO_ENTRADA,
} from '@/domain/manutencao/manutencao-acesso';
import { ManutencaoSetoresPorModulo } from '@/domain/manutencao/manutencao-setores-por-modulo';
import {
  OrdemAbertura,
  type AberturaEntrada,
  type AlvoAberto,
} from '@/domain/manutencao/ordem-abertura';
import { SetorOperacional } from '@/domain/manutencao/setor-operacional';
import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { requireInternoQualquerModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { arquivoOpcional, subirFotoOrdem } from '@/lib/manutencao/enviar-foto-ordem';
import { persistirFotoAbertura } from '@/lib/manutencao/persistir-foto-ordem';
import { OrdemLeitura, type ClienteOrdem } from './manutencao-ordem-leitura';

const MENSAGEM_ABERTA = 'Ordem aberta.';
const MENSAGEM_FALHA_ABERTURA = 'Não foi possível abrir a ordem.';
const AVISO_FOTO = 'A foto não foi salva.';

type Cliente = ClienteOrdem;
type Resultado = { ok: false; mensagem: string };
type ResultadoAbertura = { ok: true; numero: number; mensagem: string } | Resultado;
type MaquinaLinha = { id: string; ativo: boolean; setor_id: string };
type SetorLinha = { id: string; tipo: string; ativo: boolean };
type OrdemCriada = { id: string; numero: number };

export async function abrirCorretiva(
  entrada: AberturaEntrada,
  foto: File | null = null,
): Promise<ResultadoAbertura> {
  const { snap, usuarioId } = await requireInternoQualquerModulo(
    MODULOS_MANUTENCAO_ENTRADA,
    'editar',
  );
  const arquivo = arquivoOpcional(foto);
  if (!arquivo.ok) return arquivo;
  const client = supabaseClientFactory.createServiceRoleClient();
  const leitura = new OrdemLeitura(client);
  const validacao = new OrdemAbertura().validar(
    entrada,
    await lerMaquina(client, entrada.maquinaId),
    await lerSetor(client, entrada),
    await setoresParaAbrir(leitura, snap),
  );
  if (!validacao.ok) return validacao;
  const criada = await inserirCorretiva(client, entrada, validacao, usuarioId);
  if (!criada.ok) return criada;
  return concluir(client, criada.ordem, arquivo.arquivo);
}

async function setoresParaAbrir(
  leitura: OrdemLeitura,
  snap: UsuarioAuthzSnapshot,
): Promise<string[] | 'todos'> {
  if (new ManutencaoAcesso().executaOficina(snap)) return 'todos';
  const codigos = new ManutencaoSetoresPorModulo().codigosElegiveis(snap);
  return leitura.setoresPorCodigos(codigos);
}

async function lerMaquina(
  client: Cliente,
  maquinaId: string,
): Promise<{ id: string; ativo: boolean; setorId: string } | null> {
  if (!maquinaId.trim()) return null;
  const { data, error } = await client
    .from('manutencao_maquinas' as never)
    .select('id, ativo, setor_id')
    .eq('id', maquinaId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const linha = data as MaquinaLinha;
  return { id: linha.id, ativo: linha.ativo, setorId: linha.setor_id };
}

async function lerSetor(
  client: Cliente,
  entrada: AberturaEntrada,
): Promise<{ id: string; operacional: boolean } | null> {
  if (entrada.maquinaId.trim() || !entrada.setorId.trim() || entrada.setorId === ALVO_FABRICA) {
    return null;
  }
  const { data, error } = await client
    .from('pessoas_setores' as never)
    .select('id, tipo, ativo')
    .eq('id', entrada.setorId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const linha = data as SetorLinha;
  return { id: linha.id, operacional: new SetorOperacional().elegivel(linha) };
}

async function inserirCorretiva(
  client: Cliente,
  entrada: AberturaEntrada,
  alvo: AlvoAberto,
  usuarioId: string,
): Promise<{ ok: true; ordem: OrdemCriada } | Resultado> {
  const { data, error } = await client
    .from('manutencao_ordens' as never)
    .insert(linhaCorretiva(entrada, alvo, usuarioId) as never)
    .select('id, numero');
  if (error) return { ok: false, mensagem: error.message };
  const ordem = ((data ?? []) as OrdemCriada[])[0];
  if (!ordem || typeof ordem.numero !== 'number') {
    return { ok: false, mensagem: MENSAGEM_FALHA_ABERTURA };
  }
  return { ok: true, ordem };
}

function linhaCorretiva(entrada: AberturaEntrada, alvo: AlvoAberto, usuarioId: string) {
  return {
    tipo: 'corretiva',
    escopo: alvo.escopo,
    maquina_id: alvo.maquinaId,
    setor_id: alvo.setorId,
    urgencia: entrada.urgencia,
    tipo_problema: entrada.tipoProblema,
    descricao: alvo.descricao,
    status: 'aberta',
    aberta_por: usuarioId,
  };
}

async function concluir(
  client: Cliente,
  ordem: OrdemCriada,
  arquivo: File | null,
): Promise<ResultadoAbertura> {
  const aviso = await anexarFoto(client, ordem, arquivo);
  return {
    ok: true,
    numero: ordem.numero,
    mensagem: aviso ? `${MENSAGEM_ABERTA} ${aviso}` : MENSAGEM_ABERTA,
  };
}

async function anexarFoto(
  client: Cliente,
  ordem: OrdemCriada,
  arquivo: File | null,
): Promise<string | null> {
  if (!arquivo) return null;
  const enviada = await subirFotoOrdem(ordem.numero, arquivo);
  if (!enviada.ok) return AVISO_FOTO;
  const gravada = await persistirFotoAbertura(client, ordem.id, {
    url: enviada.url,
    id: enviada.id,
  });
  return gravada.ok ? null : AVISO_FOTO;
}
