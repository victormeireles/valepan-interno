'use server';

import { PessoasPontoTurnoStore } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';
import { PessoasPontoVinculoStore } from '@/data/pessoas/ponto/PessoasPontoVinculoStore';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { PessoasPontoVinculoManager, type VinculoResultado } from '@/lib/services/pessoas-ponto-vinculo-manager';
import { PessoasPontoVinculosConsulta, type VinculosPonto } from '@/lib/services/pessoas-ponto-vinculos-consulta';

export async function lerVinculosPonto(): Promise<VinculosPonto> {
  await requireInternoModulo('interno_pessoas', 'ler');
  const client = supabaseClientFactory.createServiceRoleClient();
  return new PessoasPontoVinculosConsulta(
    new PessoasPontoVinculoStore(client),
    new PessoasPontoTurnoStore(client),
  ).ler();
}

export async function vincularPonto(colaboradorId: string, rhidPersonId: number): Promise<VinculoResultado> {
  return (await managerAutorizado()).vincular(colaboradorId, rhidPersonId);
}

export async function desvincularPonto(colaboradorId: string): Promise<VinculoResultado> {
  return (await managerAutorizado()).desvincular(colaboradorId);
}

export async function marcarForaDoPonto(colaboradorId: string): Promise<VinculoResultado> {
  return (await managerAutorizado()).marcarForaDoPonto(colaboradorId);
}

export async function voltarVinculoAPendente(colaboradorId: string): Promise<VinculoResultado> {
  return (await managerAutorizado()).voltarAPendente(colaboradorId);
}

async function managerAutorizado(): Promise<PessoasPontoVinculoManager> {
  await requireInternoModulo('interno_pessoas', 'editar');
  return new PessoasPontoVinculoManager(
    new PessoasPontoVinculoStore(supabaseClientFactory.createServiceRoleClient()),
  );
}
