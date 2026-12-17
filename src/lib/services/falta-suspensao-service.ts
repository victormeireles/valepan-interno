import type { SupabaseClient } from '@supabase/supabase-js';
import { FaltaSuspensaoStore } from '@/data/pessoas/FaltaSuspensaoStore';
import { FeriasFalta } from '@/domain/pessoas/ferias-falta';
import { SuspensaoPeriodo, type SuspensaoEntrada, type SuspensaoPedido } from '@/domain/pessoas/suspensao-periodo';
import { SuspensaoPlanejador, type SuspensaoPlano } from '@/domain/pessoas/suspensao-plano';
import { formatISODateBrNoYear } from '@/lib/utils/date-utils';

export type SuspensaoAlvo = {
  colaboradorId: string;
  nome: string;
  /** Dias da falta que gera a medida. */
  datas: string[];
  /** Faltas que já existiam antes da edição. Vazio num lançamento novo. */
  origemIds: string[];
  medida: string | null | undefined;
  entrada: SuspensaoEntrada | undefined;
};

export type SuspensaoPreparada = {
  colaboradorId: string;
  ultimaFalta: string;
  origemIds: string[];
  pedido: SuspensaoPedido | null;
  plano: SuspensaoPlano;
  vinculadas: string[];
};

/** Mantém os dias de suspensão iguais ao que a medida da falta pede. */
export class FaltaSuspensaoService {
  private readonly store: FaltaSuspensaoStore;

  constructor(
    client: SupabaseClient,
    private readonly periodo = new SuspensaoPeriodo(),
    private readonly planejador = new SuspensaoPlanejador(),
    private readonly ferias = new FeriasFalta(),
  ) {
    this.store = new FaltaSuspensaoStore(client);
  }

  /** Valida tudo antes de mexer na falta. Lança erro com a mensagem para a tela. */
  async preparar(alvo: SuspensaoAlvo): Promise<SuspensaoPreparada> {
    const ultimaFalta = [...alvo.datas].sort().at(-1) ?? '';
    const pedido = alvo.medida === 'suspensao' ? this.periodo.ler(alvo.entrada, ultimaFalta) : null;
    const datas = pedido ? this.periodo.datas(pedido) : [];
    const [vinculadas, ocupantes] = await Promise.all([
      this.store.vinculadas(alvo.origemIds),
      this.store.ativasEm(alvo.colaboradorId, datas),
    ]);
    const plano = this.planejador.planejar(datas, vinculadas, ocupantes);
    this.recusarConflitos(plano.conflitos);
    await this.recusarFerias(alvo, datas);
    return {
      colaboradorId: alvo.colaboradorId,
      ultimaFalta,
      origemIds: alvo.origemIds,
      pedido,
      plano,
      vinculadas: vinculadas.filter((dia) => datas.includes(dia.data)).map((dia) => dia.id),
    };
  }

  /** Grava depois que a falta foi salva. Devolve a frase com os dias, se houver suspensão. */
  async aplicar(preparada: SuspensaoPreparada): Promise<string> {
    const { origemIds, pedido, plano } = preparada;
    await this.store.gravarPedido(origemIds, null);
    await this.store.cancelar(plano.cancelar);
    await this.store.reabrir(plano.reabrir);
    if (!pedido) return '';
    const origem = await this.store.faltaEm(preparada.colaboradorId, preparada.ultimaFalta);
    if (!origem) throw new Error('A falta que gera a suspensão não foi encontrada.');
    await this.store.gravarPedido([origem.id], pedido);
    await this.store.vincular(origem.id, preparada.vinculadas);
    await this.store.converter(origem.id, plano.converter);
    await this.store.inserir(origem, plano.inserir);
    return this.periodo.resumo(pedido);
  }

  /** A falta foi cancelada: os dias gerados por ela deixam de valer. */
  async liberar(origemIds: string[]): Promise<void> {
    const vinculadas = await this.store.vinculadas(origemIds);
    const plano = this.planejador.planejar([], vinculadas, []);
    await this.store.cancelar(plano.cancelar);
    await this.store.reabrir(plano.reabrir);
  }

  private recusarConflitos(datas: string[]): void {
    if (datas.length === 0) return;
    const dias = datas.map((data) => formatISODateBrNoYear(data)).join(', ');
    throw new Error(`Já há falta classificada em ${dias}. Ajuste esses dias ou mude o início da suspensão.`);
  }

  private async recusarFerias(alvo: SuspensaoAlvo, datas: string[]): Promise<void> {
    if (datas.length === 0) return;
    const atingidos = this.ferias.atingidos(datas, await this.store.ferias(alvo.colaboradorId));
    if (atingidos.length > 0) throw new Error(this.ferias.mensagemAusencia(alvo.nome, atingidos));
  }
}
