import type { SupabaseClient } from '@supabase/supabase-js';
import { FaltaPeriodoBloco, type FaltaDiaBloco } from '@/domain/pessoas/falta-periodo-bloco';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { faltaAnexoService } from '@/lib/services/falta-anexo-service';

export type RealocacaoAnexo = 'movido' | 'mantido' | 'falhou';

type LinhaFalta = {
  id: string;
  data: string;
  classificacao: string;
  medida: string | null;
  anexo_storage_path: string | null;
};

const periodos = new FaltaPeriodoBloco();

export class FaltaAnexoPeriodoService {
  constructor(private readonly anexos = faltaAnexoService) {}

  async realocar(deId: string, paraId: string): Promise<RealocacaoAnexo> {
    try {
      return await this.aplicar(deId, paraId);
    } catch {
      return 'falhou';
    }
  }

  private async aplicar(deId: string, paraId: string): Promise<RealocacaoAnexo> {
    const bloco = await this.blocoDe(deId);
    const primeiro = bloco?.dias[0];
    const ultimo = bloco?.dias[bloco.dias.length - 1];
    if (!bloco || !primeiro || !ultimo) return 'falhou';
    if (primeiro.id !== deId || ultimo.id !== paraId) return 'mantido';
    if (ultimo.temAnexo) return 'movido';
    if (!primeiro.temAnexo) return 'mantido';
    return (await this.anexos.realocarParaUltimo(deId, paraId)) ? 'movido' : 'falhou';
  }

  private async blocoDe(faltaId: string) {
    const dias = await this.diasDoColaborador(faltaId);
    return periodos.montar(dias).find((bloco) => bloco.dias.some((dia) => dia.id === faltaId));
  }

  private async diasDoColaborador(faltaId: string): Promise<FaltaDiaBloco[]> {
    const db = this.cliente();
    const colaboradorId = await this.colaboradorId(db, faltaId);
    if (!colaboradorId) return [];
    const lista = await db
      .from('pessoas_faltas')
      .select('id, data, classificacao, medida, anexo_storage_path')
      .eq('colaborador_id', colaboradorId)
      .is('cancelada_em', null);
    if (lista.error) throw new Error(lista.error.message);
    return ((lista.data ?? []) as LinhaFalta[]).map(paraDia);
  }

  private async colaboradorId(db: SupabaseClient, faltaId: string): Promise<string | null> {
    const falta = await db
      .from('pessoas_faltas')
      .select('colaborador_id')
      .eq('id', faltaId)
      .is('cancelada_em', null)
      .maybeSingle();
    if (falta.error) throw new Error(falta.error.message);
    return (falta.data as { colaborador_id: string } | null)?.colaborador_id ?? null;
  }

  private cliente(): SupabaseClient {
    return supabaseClientFactory.createServiceRoleClient() as unknown as SupabaseClient;
  }
}

function paraDia(linha: LinhaFalta): FaltaDiaBloco {
  return {
    id: linha.id,
    data: linha.data,
    classificacao: linha.classificacao,
    medida: linha.medida,
    justificativa: null,
    temAnexo: Boolean(linha.anexo_storage_path),
  };
}
