import type { FaltaEdicaoPatch } from '@/domain/pessoas/falta-campos';
import type { SuspensaoEntrada } from '@/domain/pessoas/suspensao-periodo';
import { FaltaSuspensaoStore, type FaltaDeOrigem } from '@/data/pessoas/FaltaSuspensaoStore';
import { supabaseClientFactory } from '@/lib/clients/supabase-client-factory';
import { FaltaPeriodoAjusteService, type ResultadoPeriodoFalta } from './falta-periodo-ajuste-service';
import { FaltaSuspensaoService } from './falta-suspensao-service';

type BancoFalta = ReturnType<typeof supabaseClientFactory.createServiceRoleClient>;

export type FaltaEdicaoPedido = { datas?: string[]; suspensao?: SuspensaoEntrada };

/** Salva a edição da falta e deixa os dias de suspensão de acordo com ela. */
export class FaltaEdicaoService {
  constructor(
    private readonly client: BancoFalta,
    private readonly periodos = new FaltaPeriodoAjusteService(),
    private readonly suspensoes = new FaltaSuspensaoService(client),
  ) {}

  async editar(ids: string[], valores: FaltaEdicaoPatch, pedido: FaltaEdicaoPedido): Promise<ResultadoPeriodoFalta> {
    try {
      return await this.executar(ids, valores, pedido);
    } catch (error) {
      const mensagem = error instanceof Error ? error.message : 'Não foi possível atualizar a falta.';
      return { ok: false, mensagem };
    }
  }

  private async executar(
    ids: string[],
    valores: FaltaEdicaoPatch,
    pedido: FaltaEdicaoPedido,
  ): Promise<ResultadoPeriodoFalta> {
    const origens = await new FaltaSuspensaoStore(this.client).origens(ids);
    const [primeira] = origens;
    if (!primeira) return { ok: false, mensagem: 'Essa falta não está mais ativa. Atualize a lista.' };
    const datas = pedido.datas ?? origens.map((falta) => falta.data);
    if (this.faltamDias(valores, pedido, origens)) {
      return { ok: false, mensagem: 'Informe quantos dias de suspensão.' };
    }
    const preparada = await this.suspensoes.preparar({
      colaboradorId: primeira.colaboradorId,
      nome: await this.nome(primeira.colaboradorId),
      datas,
      origemIds: ids,
      medida: valores.medida,
      entrada: pedido.suspensao,
    });
    const salvo = await this.periodos.aplicar(this.client, ids, valores, datas);
    if (!salvo.ok) return salvo;
    const dias = await this.suspensoes.aplicar(preparada);
    return { ok: true, mensagem: [salvo.mensagem, dias].filter(Boolean).join(' ') };
  }

  /** Só a suspensão antiga, gravada sem dias, pode continuar sem eles. */
  private faltamDias(valores: FaltaEdicaoPatch, pedido: FaltaEdicaoPedido, origens: FaltaDeOrigem[]): boolean {
    if (valores.medida !== 'suspensao' || pedido.suspensao?.dias.trim()) return false;
    return !origens.some((falta) => falta.medida === 'suspensao' && !falta.suspensao);
  }

  private async nome(colaboradorId: string): Promise<string> {
    const { data, error } = await this.client
      .from('pessoas_colaboradores' as never)
      .select('nome')
      .eq('id', colaboradorId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as { nome: string } | null)?.nome ?? 'A pessoa';
  }
}
