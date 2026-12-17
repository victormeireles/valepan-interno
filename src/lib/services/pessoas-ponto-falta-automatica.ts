import type { SupabaseClient } from '@supabase/supabase-js';
import { PessoasPontoFaltaGravacaoStore } from '@/data/pessoas/ponto/PessoasPontoFaltaGravacaoStore';
import { PessoasPontoFaltaAvaliacao } from './pessoas-ponto-falta-avaliacao';

export type FaltaAutomaticaResultado = { lancadas: number; canceladas: number };

/** Depois de cada sincronização: lança quem passou do limite e desfaz quem chegou depois. */
export class PessoasPontoFaltaAutomatica {
  constructor(
    client: SupabaseClient,
    private readonly avaliacao: Pick<PessoasPontoFaltaAvaliacao, 'executar'> = new PessoasPontoFaltaAvaliacao(client),
    private readonly gravacao: Pick<
      PessoasPontoFaltaGravacaoStore,
      'lancar' | 'cancelarPorEntrada'
    > = new PessoasPontoFaltaGravacaoStore(client),
  ) {}

  async executar(asOf: Date): Promise<FaltaAutomaticaResultado> {
    const avaliadas = await this.avaliacao.executar(asOf);
    let canceladas = 0;
    for (const { item } of avaliadas) {
      if (!item.bateu || !item.lancada) continue;
      canceladas += await this.gravacao.cancelarPorEntrada(item.colaboradorId, item.data);
    }
    const lancadas = await this.gravacao.lancar(
      avaliadas
        .filter(({ decisao }) => decisao === 'lancar')
        .map(({ item }) => ({ colaboradorId: item.colaboradorId, data: item.data, limite: item.limite })),
    );
    return { lancadas, canceladas };
  }
}
