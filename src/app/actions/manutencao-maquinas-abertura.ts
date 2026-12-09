'use server';

import { MODULOS_MANUTENCAO_ENTRADA } from '@/domain/manutencao/manutencao-acesso';
import { SetorOperacional, type SetorLinha } from '@/domain/manutencao/setor-operacional';
import { requireInternoQualquerModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { type ClienteOrdem } from './manutencao-ordem-leitura';
import { SetoresLiberados } from './manutencao-setores-liberados';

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
  const { snap, usuarioId } = await requireInternoQualquerModulo(
    MODULOS_MANUTENCAO_ENTRADA,
    'editar',
  );
  const client = supabaseClientFactory.createServiceRoleClient();
  const filtro = await new SetoresLiberados(client).filtro(snap, usuarioId);
  const [maquinas, setores] = await Promise.all([
    lerAtivas(client, filtro.ids),
    lerSetores(client, filtro.ids),
  ]);
  return { maquinas, setores, permiteFabrica: filtro.permiteFabrica };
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
