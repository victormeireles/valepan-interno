'use server';

import {
  ManutencaoAcesso,
  MODULOS_MANUTENCAO_ENTRADA,
} from '@/domain/manutencao/manutencao-acesso';
import { ManutencaoSetoresPorModulo } from '@/domain/manutencao/manutencao-setores-por-modulo';
import { SetorOperacional, type SetorLinha } from '@/domain/manutencao/setor-operacional';
import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { requireInternoQualquerModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { OrdemLeitura, type ClienteOrdem } from './manutencao-ordem-leitura';

export type MaquinaAberturaItem = {
  id: string;
  codigo: string;
  nome: string;
};

export type SetorAberturaItem = {
  id: string;
  nome: string;
};

export type ContextoAbertura = {
  maquinas: MaquinaAberturaItem[];
  setores: SetorAberturaItem[];
  permiteFabrica: boolean;
};

export async function listarContextoAbertura(): Promise<ContextoAbertura> {
  const { snap } = await requireInternoQualquerModulo(MODULOS_MANUTENCAO_ENTRADA, 'editar');
  const client = supabaseClientFactory.createServiceRoleClient();
  const oficina = new ManutencaoAcesso().executaOficina(snap);
  const ids = oficina ? null : await idsDoEscopo(client, snap);
  const [maquinas, setores] = await Promise.all([lerAtivas(client, ids), lerSetores(client, ids)]);
  return { maquinas, setores, permiteFabrica: oficina };
}

async function idsDoEscopo(client: ClienteOrdem, snap: UsuarioAuthzSnapshot): Promise<string[]> {
  const codigos = new ManutencaoSetoresPorModulo().codigosElegiveis(snap);
  return new OrdemLeitura(client).setoresPorCodigos(codigos);
}

async function lerAtivas(
  client: ClienteOrdem,
  setores: string[] | null,
): Promise<MaquinaAberturaItem[]> {
  if (setores && setores.length === 0) return [];
  const base = client
    .from('manutencao_maquinas' as never)
    .select('id, codigo, nome')
    .eq('ativo', true);
  const filtrada = setores ? base.in('setor_id', setores) : base;
  const { data, error } = await filtrada.order('codigo');
  if (error) throw new Error(error.message);
  return (data ?? []) as MaquinaAberturaItem[];
}

async function lerSetores(
  client: ClienteOrdem,
  ids: string[] | null,
): Promise<SetorAberturaItem[]> {
  if (ids && ids.length === 0) return [];
  const base = client.from('pessoas_setores' as never).select('id, nome, tipo, ativo').order('nome');
  const filtrada = ids ? base.in('id', ids) : base;
  const { data, error } = await filtrada;
  if (error) throw new Error(error.message);
  return new SetorOperacional()
    .filtrar((data ?? []) as SetorLinha[])
    .map((setor) => ({ id: setor.id, nome: setor.nome }));
}
