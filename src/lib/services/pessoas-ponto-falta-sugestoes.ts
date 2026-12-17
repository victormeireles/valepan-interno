import type { SupabaseClient } from '@supabase/supabase-js';
import { PessoasPontoFaltaAvaliacao } from './pessoas-ponto-falta-avaliacao';

export type SugestaoFaltaItem = {
  codigo: string;
  nome: string;
  setorNome: string;
  data: string;
  limite: string;
  /** Sem batida anterior guardada: pode ser falta de histórico ou cadastro no relógio. */
  semHistorico: boolean;
};

/** Ausências que o ponto não lança sozinho e alguém precisa conferir. */
export class PessoasPontoFaltaSugestoes {
  constructor(
    client: SupabaseClient,
    private readonly avaliacao = new PessoasPontoFaltaAvaliacao(client),
  ) {}

  async listar(asOf = new Date()): Promise<SugestaoFaltaItem[]> {
    return (await this.avaliacao.executar(asOf))
      .filter(({ decisao }) => decisao === 'conferir')
      .map(({ item }) => ({
        codigo: item.codigo,
        nome: item.nome,
        setorNome: item.setorNome,
        data: item.data,
        limite: item.limite,
        semHistorico: !item.jaBatiaPonto,
      }))
      .sort((a, b) => a.setorNome.localeCompare(b.setorNome, 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'));
  }
}
