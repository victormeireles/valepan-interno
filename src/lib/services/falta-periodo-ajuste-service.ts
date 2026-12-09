import type { FaltaEdicaoPatch } from '@/domain/pessoas/falta-campos';
import { FeriasFalta } from '@/domain/pessoas/ferias-falta';
import type { PeriodoFerias } from '@/domain/pessoas/ferias-periodo';
import { FaltaLancamento } from '@/domain/pessoas/falta-lancamento';
import { FaltaPeriodoAjuste, type AjustePeriodo } from '@/domain/pessoas/falta-periodo-ajuste';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { faltaAnexoService } from '@/lib/services/falta-anexo-service';
import { extractCalendarDate } from '@/lib/utils/date-utils';

type BancoFalta = ReturnType<typeof supabaseClientFactory.createServiceRoleClient>;

type LinhaPeriodo = {
  id: string;
  data: string;
  colaborador_id: string;
  setor_id: string | null;
  turno_id: string | null;
  anexo_storage_path: string | null;
};

type DiaInserido = { id: string; data: string };

export type ResultadoPeriodoFalta = { ok: boolean; mensagem: string };

export class FaltaPeriodoAjusteService {
  constructor(
    private readonly ajuste = new FaltaPeriodoAjuste(),
    private readonly lancamento = new FaltaLancamento(),
    private readonly ferias = new FeriasFalta(),
    private readonly anexos = faltaAnexoService,
  ) {}

  async aplicar(
    client: BancoFalta,
    ids: string[],
    campos: FaltaEdicaoPatch,
    datas: string[],
  ): Promise<ResultadoPeriodoFalta> {
    try {
      return await this.executar(client, ids, campos, datas);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : 'Não foi possível atualizar o período.';
      return { ok: false, mensagem };
    }
  }

  private async executar(
    client: BancoFalta,
    ids: string[],
    campos: FaltaEdicaoPatch,
    datas: string[],
  ): Promise<ResultadoPeriodoFalta> {
    const linhas = await this.linhas(client, ids);
    const referencia = this.referencia(linhas, ids);
    const pedido = this.ajuste.separar(this.datasDe(linhas), datas);
    const bloqueio = await this.bloqueio(client, referencia.colaborador_id, pedido.incluir);
    if (bloqueio) return bloqueio;
    const inseridas = await this.inserir(client, referencia, pedido.incluir, campos);
    try {
      await this.gravarRestante(client, linhas, campos, pedido, inseridas);
    } catch (error) {
      await this.cancelar(client, inseridas.map((dia) => dia.id)).catch(() => undefined);
      throw error;
    }
    return this.confirmar(pedido);
  }

  private async gravarRestante(
    client: BancoFalta,
    linhas: LinhaPeriodo[],
    campos: FaltaEdicaoPatch,
    pedido: AjustePeriodo,
    inseridas: DiaInserido[],
  ): Promise<void> {
    await this.atualizar(client, this.idsDas(linhas, pedido.manter), campos);
    await this.preservarAnexo(linhas, pedido.retirar, inseridas);
    await this.cancelar(client, this.idsDas(linhas, pedido.retirar));
  }

  private async linhas(client: BancoFalta, ids: string[]): Promise<LinhaPeriodo[]> {
    const consulta = await client
      .from('pessoas_faltas' as never)
      .select('id, data, colaborador_id, setor_id, turno_id, anexo_storage_path')
      .in('id', ids)
      .is('cancelada_em', null);
    if (consulta.error) throw new Error(consulta.error.message);
    return (consulta.data ?? []) as LinhaPeriodo[];
  }

  private referencia(linhas: LinhaPeriodo[], ids: string[]): LinhaPeriodo {
    const colaboradorId = linhas[0]?.colaborador_id;
    const mesmoColaborador = Boolean(colaboradorId)
      && linhas.every((linha) => linha.colaborador_id === colaboradorId);
    const completa = linhas.length > 0 && linhas.length === new Set(ids).size;
    if (!completa || !mesmoColaborador || !linhas[0]) {
      throw new Error('Não foi possível atualizar o período.');
    }
    return linhas[0];
  }

  private async bloqueio(
    client: BancoFalta,
    colaboradorId: string,
    incluir: string[],
  ): Promise<ResultadoPeriodoFalta | null> {
    if (incluir.length === 0) return null;
    const conflitos = this.ajuste.conflitos(incluir, await this.ocupadas(client, colaboradorId, incluir));
    if (conflitos.length > 0) return { ok: false, mensagem: this.lancamento.mensagem(0, conflitos) };
    const aviso = await this.avisoFerias(client, colaboradorId, incluir);
    if (aviso) return { ok: false, mensagem: aviso };
    return null;
  }

  private async ocupadas(client: BancoFalta, colaboradorId: string, datas: string[]): Promise<string[]> {
    const existentes = await client
      .from('pessoas_faltas' as never)
      .select('data')
      .eq('colaborador_id', colaboradorId)
      .in('data', datas)
      .is('cancelada_em', null);
    if (existentes.error) throw new Error(existentes.error.message);
    return ((existentes.data ?? []) as { data: string }[]).map((row) => extractCalendarDate(row.data));
  }

  private async avisoFerias(client: BancoFalta, colaboradorId: string, datas: string[]): Promise<string | null> {
    const consulta = await client
      .from('pessoas_ferias' as never)
      .select('inicio, volta')
      .eq('colaborador_id', colaboradorId)
      .is('cancelada_em', null);
    if (consulta.error) throw new Error(consulta.error.message);
    const atingidos = this.ferias.atingidos(datas, (consulta.data ?? []) as PeriodoFerias[]);
    if (atingidos.length === 0) return null;
    return this.ferias.mensagemAusencia(await this.nomeDe(client, colaboradorId), atingidos);
  }

  private async nomeDe(client: BancoFalta, colaboradorId: string): Promise<string> {
    const pessoa = await client
      .from('pessoas_colaboradores' as never)
      .select('nome')
      .eq('id', colaboradorId)
      .maybeSingle();
    if (pessoa.error) throw new Error(pessoa.error.message);
    return (pessoa.data as { nome: string } | null)?.nome ?? '';
  }

  private async inserir(
    client: BancoFalta,
    referencia: LinhaPeriodo,
    datas: string[],
    campos: FaltaEdicaoPatch,
  ): Promise<DiaInserido[]> {
    if (datas.length === 0) return [];
    const gravacao = await client
      .from('pessoas_faltas' as never)
      .insert(this.linhasNovas(referencia, datas, campos) as never)
      .select('id, data');
    if (gravacao.error?.code === '23505') {
      throw new Error('Já existe falta ativa em alguma dessas datas.');
    }
    if (gravacao.error) throw new Error(gravacao.error.message);
    return ((gravacao.data ?? []) as DiaInserido[]).map((linha) => ({
      id: linha.id,
      data: extractCalendarDate(linha.data),
    }));
  }

  private linhasNovas(referencia: LinhaPeriodo, datas: string[], campos: FaltaEdicaoPatch) {
    return datas.map((data) => ({
      colaborador_id: referencia.colaborador_id,
      data,
      classificacao: campos.classificacao,
      justificativa: campos.justificativa,
      medida: campos.medida ?? null,
      setor_id: referencia.setor_id,
      turno_id: referencia.turno_id,
    }));
  }

  private async atualizar(client: BancoFalta, ids: string[], campos: FaltaEdicaoPatch): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await client
      .from('pessoas_faltas' as never)
      .update(campos as never)
      .in('id', ids)
      .is('cancelada_em', null);
    if (error) throw new Error(error.message);
  }

  private async preservarAnexo(linhas: LinhaPeriodo[], retirar: string[], inseridas: DiaInserido[]): Promise<void> {
    const fora = new Set(retirar);
    const removidas = linhas.filter((linha) => fora.has(extractCalendarDate(linha.data)));
    const mantidas = linhas.filter((linha) => !fora.has(extractCalendarDate(linha.data)));
    const origem = removidas.find((linha) => linha.anexo_storage_path);
    const destino = this.ultimoId(mantidas, inseridas);
    if (!origem || !destino || destino === origem.id) return;
    if (mantidas.some((linha) => linha.anexo_storage_path)) return;
    try {
      await this.anexos.realocarParaUltimo(origem.id, destino);
    } catch {
      return;
    }
  }

  private ultimoId(mantidas: LinhaPeriodo[], inseridas: DiaInserido[]): string | null {
    const candidatos = [
      ...mantidas.map((linha) => ({ id: linha.id, data: extractCalendarDate(linha.data) })),
      ...inseridas,
    ].sort((esquerda, direita) => esquerda.data.localeCompare(direita.data));
    return candidatos[candidatos.length - 1]?.id ?? null;
  }

  private async cancelar(client: BancoFalta, ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const { error } = await client
      .from('pessoas_faltas' as never)
      .update({ cancelada_em: new Date().toISOString(), motivo_cancelamento: 'Período ajustado.' } as never)
      .in('id', ids);
    if (error) throw new Error(error.message);
  }

  private idsDas(linhas: LinhaPeriodo[], datas: string[]): string[] {
    const desejadas = new Set(datas);
    return linhas.filter((linha) => desejadas.has(extractCalendarDate(linha.data))).map((linha) => linha.id);
  }

  private datasDe(linhas: LinhaPeriodo[]): string[] {
    return linhas.map((linha) => extractCalendarDate(linha.data));
  }

  private confirmar(pedido: AjustePeriodo): ResultadoPeriodoFalta {
    const total = pedido.manter.length + pedido.incluir.length;
    const mudouDatas = pedido.incluir.length > 0 || pedido.retirar.length > 0;
    if (mudouDatas || total !== 1) return { ok: true, mensagem: 'Período atualizado.' };
    return { ok: true, mensagem: 'Falta atualizada.' };
  }
}
