import type { SupabaseClient } from '@supabase/supabase-js';
import { FaltaSuspensaoStore } from '@/data/pessoas/FaltaSuspensaoStore';
import { FeriasFalta } from '@/domain/pessoas/ferias-falta';
import { SuspensaoPeriodo, type SuspensaoPedido } from '@/domain/pessoas/suspensao-periodo';
import { SuspensaoPlanejador } from '@/domain/pessoas/suspensao-plano';
import { formatISODateBrNoYear } from '@/lib/utils/date-utils';

export type PessoaSuspensa = { id: string; nome: string; setor_id: string | null; turno_id: string | null };

type GravacaoSuspensao = Pick<FaltaSuspensaoStore, 'ativasEm' | 'ferias' | 'inserirAvulsa' | 'converter'>;

/** Suspensão aplicada por outro motivo que não uma falta: só grava os dias suspensos. */
export class SuspensaoAvulsaService {
  constructor(
    private readonly store: GravacaoSuspensao,
    private readonly periodo = new SuspensaoPeriodo(),
    private readonly planejador = new SuspensaoPlanejador(),
    private readonly ferias = new FeriasFalta(),
  ) {}

  static comCliente(client: SupabaseClient): SuspensaoAvulsaService {
    return new SuspensaoAvulsaService(new FaltaSuspensaoStore(client));
  }

  async lancar(pessoa: PessoaSuspensa, pedido: SuspensaoPedido): Promise<{ mensagem: string; ids: string[] }> {
    const datas = this.periodo.datas(pedido);
    const plano = this.planejador.planejar(datas, [], await this.store.ativasEm(pessoa.id, datas));
    if (plano.conflitos.length > 0) {
      const dias = plano.conflitos.map((data) => formatISODateBrNoYear(data)).join(', ');
      throw new Error(`Já há falta classificada em ${dias}. Ajuste esses dias ou mude o início da suspensão.`);
    }
    const atingidos = this.ferias.atingidos(datas, await this.store.ferias(pessoa.id));
    if (atingidos.length > 0) throw new Error(this.ferias.mensagemAusencia(pessoa.nome, atingidos));
    await this.store.inserirAvulsa(pessoa, plano.inserir);
    await this.store.converter(null, plano.converter);
    const gravadas = await this.store.ativasEm(pessoa.id, datas);
    const ids = [...gravadas].sort((a, b) => a.data.localeCompare(b.data)).map((dia) => dia.id);
    return { mensagem: this.periodo.resumo(pedido), ids };
  }
}
