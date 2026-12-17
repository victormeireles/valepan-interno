import type { SupabaseClient } from '@supabase/supabase-js';
import type { PeriodoFerias } from '@/domain/pessoas/ferias-periodo';
import type { SuspensaoPedido } from '@/domain/pessoas/suspensao-periodo';
import type { FaltaOrigem, SuspensaoDiaLancado } from '@/domain/pessoas/suspensao-plano';
import { extractCalendarDate } from '@/lib/utils/date-utils';

export type FaltaDeOrigem = {
  id: string;
  colaboradorId: string;
  data: string;
  setorId: string | null;
  turnoId: string | null;
  medida: string | null;
  suspensao: SuspensaoPedido | null;
};

const CAMPOS_DIA = 'id, data, classificacao, origem';
const CAMPOS_ORIGEM = 'id, colaborador_id, data, setor_id, turno_id, medida, suspensao_dias, suspensao_inicio';

/** Leitura e gravação dos dias de suspensão ligados a uma falta. */
export class FaltaSuspensaoStore {
  constructor(private readonly client: SupabaseClient) {}

  async origens(ids: string[]): Promise<FaltaDeOrigem[]> {
    if (ids.length === 0) return [];
    const { data, error } = await this.faltas().select(CAMPOS_ORIGEM).in('id', ids).is('cancelada_em', null);
    if (error) throw new Error(error.message);
    return ((data ?? []) as OrigemDb[]).map(paraOrigem);
  }

  async faltaEm(colaboradorId: string, dia: string): Promise<FaltaDeOrigem | null> {
    const { data, error } = await this.faltas()
      .select(CAMPOS_ORIGEM)
      .eq('colaborador_id', colaboradorId)
      .eq('data', dia)
      .is('cancelada_em', null)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? paraOrigem(data as OrigemDb) : null;
  }

  async vinculadas(origemIds: string[]): Promise<SuspensaoDiaLancado[]> {
    if (origemIds.length === 0) return [];
    const { data, error } = await this.faltas()
      .select(CAMPOS_DIA)
      .in('suspensao_origem_id', origemIds)
      .is('cancelada_em', null);
    if (error) throw new Error(error.message);
    return ((data ?? []) as DiaDb[]).map(paraDia);
  }

  async ativasEm(colaboradorId: string, datas: string[]): Promise<SuspensaoDiaLancado[]> {
    if (datas.length === 0) return [];
    const { data, error } = await this.faltas()
      .select(CAMPOS_DIA)
      .eq('colaborador_id', colaboradorId)
      .in('data', datas)
      .is('cancelada_em', null);
    if (error) throw new Error(error.message);
    return ((data ?? []) as DiaDb[]).map(paraDia);
  }

  async ferias(colaboradorId: string): Promise<PeriodoFerias[]> {
    const { data, error } = await this.client
      .from('pessoas_ferias' as never)
      .select('inicio, volta')
      .eq('colaborador_id', colaboradorId)
      .is('cancelada_em', null);
    if (error) throw new Error(error.message);
    return (data ?? []) as PeriodoFerias[];
  }

  async inserir(origem: FaltaDeOrigem, datas: string[]): Promise<void> {
    await this.inserirDias(datas, {
      colaborador_id: origem.colaboradorId,
      suspensao_origem_id: origem.id,
      setor_id: origem.setorId,
      turno_id: origem.turnoId,
    });
  }

  async inserirAvulsa(
    pessoa: { id: string; setor_id: string | null; turno_id: string | null },
    datas: string[],
  ): Promise<void> {
    await this.inserirDias(datas, {
      colaborador_id: pessoa.id,
      suspensao_origem_id: null,
      setor_id: pessoa.setor_id,
      turno_id: pessoa.turno_id,
    });
  }

  private async inserirDias(datas: string[], dono: Record<string, unknown>): Promise<void> {
    if (datas.length === 0) return;
    const linhas = datas.map((data) => ({ ...dono, data, classificacao: 'suspensao', origem: 'suspensao' }));
    const { error } = await this.faltas().insert(linhas as never);
    if (error) throw new Error(error.message);
  }

  async converter(origemId: string | null, ids: string[]): Promise<void> {
    await this.atualizar(ids, { classificacao: 'suspensao', medida: null, suspensao_origem_id: origemId });
  }

  async vincular(origemId: string, ids: string[]): Promise<void> {
    await this.atualizar(ids, { suspensao_origem_id: origemId });
  }

  async reabrir(ids: string[]): Promise<void> {
    await this.atualizar(ids, { classificacao: 'pendente', suspensao_origem_id: null });
  }

  async cancelar(ids: string[]): Promise<void> {
    await this.atualizar(ids, {
      cancelada_em: new Date().toISOString(),
      motivo_cancelamento: 'Suspensão alterada.',
    });
  }

  async gravarPedido(ids: string[], pedido: SuspensaoPedido | null): Promise<void> {
    await this.atualizar(ids, {
      suspensao_dias: pedido?.dias ?? null,
      suspensao_inicio: pedido?.inicio ?? null,
    });
  }

  private async atualizar(ids: string[], valores: Record<string, unknown>): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await this.faltas().update(valores as never).in('id', ids);
    if (error) throw new Error(error.message);
  }

  private faltas() {
    return this.client.from('pessoas_faltas' as never);
  }
}

type DiaDb = { id: string; data: string; classificacao: string; origem: FaltaOrigem };

type OrigemDb = {
  id: string;
  colaborador_id: string;
  data: string;
  setor_id: string | null;
  turno_id: string | null;
  medida: string | null;
  suspensao_dias: number | null;
  suspensao_inicio: string | null;
};

function paraDia(row: DiaDb): SuspensaoDiaLancado {
  return { ...row, data: extractCalendarDate(row.data) };
}

function paraOrigem(row: OrigemDb): FaltaDeOrigem {
  return {
    id: row.id,
    colaboradorId: row.colaborador_id,
    data: extractCalendarDate(row.data),
    setorId: row.setor_id,
    turnoId: row.turno_id,
    medida: row.medida,
    suspensao:
      row.suspensao_dias && row.suspensao_inicio
        ? { dias: row.suspensao_dias, inicio: extractCalendarDate(row.suspensao_inicio) }
        : null,
  };
}
