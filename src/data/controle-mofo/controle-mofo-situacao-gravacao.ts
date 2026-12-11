import type { SupabaseClient } from '@supabase/supabase-js';
import type { LocalMofo, TipoNaoConformidade } from '@/domain/controle-mofo/controle-mofo-nao-conformidade';

const PACOTES = 'controle_mofo_pacotes';

type ErroDb = { message: string } | null;

export type GravacaoMofo = {
  id: string;
  dataMofo: string;
  observacao: string | null;
  fotoPath: string | null;
  tipo: TipoNaoConformidade;
  locais: LocalMofo[] | null;
};

export async function gravarMofo(db: SupabaseClient, entrada: GravacaoMofo): Promise<void> {
  const { data, error } = await db
    .from(PACOTES)
    .update({
      situacao: 'mofou',
      data_mofo: entrada.dataMofo,
      observacao_mofo: entrada.observacao,
      foto_mofo_path: entrada.fotoPath,
      nao_conformidade_tipo: entrada.tipo,
      mofo_local: entrada.locais,
    })
    .eq('id', entrada.id)
    .select('id');
  exigir(error, data, 'Erro ao marcar mofo', 'pacote não encontrado.');
}

export async function gravarNaoConformidade(db: SupabaseClient, entrada: GravacaoMofo): Promise<void> {
  const { data, error } = await db
    .from(PACOTES)
    .update({
      data_mofo: entrada.dataMofo,
      observacao_mofo: entrada.observacao,
      nao_conformidade_tipo: entrada.tipo,
      mofo_local: entrada.locais,
      ...(entrada.fotoPath ? { foto_mofo_path: entrada.fotoPath } : {}),
    })
    .eq('id', entrada.id)
    .eq('situacao', 'mofou')
    .select('id');
  exigir(error, data, 'Erro ao editar a não conformidade', 'pacote não encontrado.');
}

export async function gravarEncerrado(
  db: SupabaseClient,
  entrada: { id: string; motivo: 'nao_localizado' | 'parou_de_acompanhar'; observacao: string | null },
): Promise<void> {
  const { data, error } = await db
    .from(PACOTES)
    .update({
      situacao: 'encerrado',
      encerramento_motivo: entrada.motivo,
      observacao_encerramento: entrada.observacao,
    })
    .eq('id', entrada.id)
    .select('id');
  exigir(error, data, 'Erro ao encerrar pacote', 'pacote não encontrado.');
}

export async function gravarReabertura(db: SupabaseClient, id: string): Promise<void> {
  const { data, error } = await db
    .from(PACOTES)
    .update({
      situacao: 'em_observacao',
      encerramento_motivo: null,
      observacao_encerramento: null,
    })
    .eq('id', id)
    .eq('situacao', 'encerrado')
    .select('id');
  exigir(error, data, 'Erro ao cancelar o encerramento', 'pacote não encontrado.');
}

export async function gravarDesfazerNaoConformidade(db: SupabaseClient, id: string): Promise<void> {
  const { data, error } = await db
    .from(PACOTES)
    .update({
      situacao: 'em_observacao',
      data_mofo: null,
      observacao_mofo: null,
      foto_mofo_path: null,
      nao_conformidade_tipo: null,
      mofo_local: null,
    })
    .eq('id', id)
    .eq('situacao', 'mofou')
    .select('id');
  exigir(error, data, 'Erro ao desfazer a não conformidade', 'pacote não encontrado.');
}

function exigir(error: ErroDb, data: unknown, acao: string, vazio: string): void {
  if (error) throw new Error(`${acao}: ${error.message}`);
  if (!Array.isArray(data) || data.length === 0) throw new Error(`${acao}: ${vazio}`);
}
