import type { SupabaseClient } from '@supabase/supabase-js';
import { PessoasPontoFaltaStore, type PacoteFaltaPonto } from '@/data/pessoas/ponto/PessoasPontoFaltaStore';
import { PessoasPontoOperacaoStore } from '@/data/pessoas/ponto/PessoasPontoOperacaoStore';
import type { VinculadoPresenca } from '@/data/pessoas/ponto/PessoasPontoStore';
import { PessoasPontoTurnoStore, type TurnoColaborador } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';
import { CalendarioDiaUtil } from '@/domain/pessoas/calendario-dia-util';
import { FaltaDiaContavel } from '@/domain/pessoas/falta-dia-contavel';
import { FeriasPeriodo } from '@/domain/pessoas/ferias-periodo';
import { PontoFaltaAvaliador } from '@/domain/pessoas/ponto/ponto-falta-avaliador';
import {
  PontoFaltaDecisao,
  type AvaliacaoParaDecidir,
  type DecisaoFalta,
} from '@/domain/pessoas/ponto/ponto-falta-decisao';

export type AvaliacaoPontoPessoa = AvaliacaoParaDecidir & {
  codigo: string;
  nome: string;
  setorNome: string;
  limite: string;
  inicio: number;
};

export type AvaliacaoDecidida = { item: AvaliacaoPontoPessoa; decisao: DecisaoFalta };

/** Cruza turno, batidas, férias e faltas de ontem e hoje. Só lê. */
export class PessoasPontoFaltaAvaliacao {
  private readonly store: PessoasPontoFaltaStore;

  constructor(
    private readonly client: SupabaseClient,
    private readonly avaliador = new PontoFaltaAvaliador(),
    private readonly decisao = new PontoFaltaDecisao(),
    private readonly calendario = new CalendarioDiaUtil(),
    private readonly ferias = new FeriasPeriodo(),
    private readonly contavel = new FaltaDiaContavel(),
  ) {
    this.store = new PessoasPontoFaltaStore(client);
  }

  async executar(asOf = new Date()): Promise<AvaliacaoDecidida[]> {
    const vinculados = await new PessoasPontoOperacaoStore(this.client).vinculados();
    // Sem PIS a batida nunca é encontrada, então a ausência dela não prova falta.
    const pessoas = vinculados.filter((pessoa) => pessoa.situacao === 'ativo' && pessoa.temPis);
    if (pessoas.length === 0) return [];
    const [turnos, pacote] = await Promise.all([
      new PessoasPontoTurnoStore(this.client).porColaborador(),
      this.store.pacote(
        pessoas.map((pessoa) => pessoa.id),
        asOf,
      ),
    ]);
    const avaliacoes = pessoas.flatMap((pessoa) => this.daPessoa(pessoa, turnos.get(pessoa.id), pacote, asOf));
    return this.decisao.decidir(await this.comHistorico(avaliacoes));
  }

  private daPessoa(
    pessoa: VinculadoPresenca,
    turno: TurnoColaborador | undefined,
    pacote: PacoteFaltaPonto,
    asOf: Date,
  ): AvaliacaoPontoPessoa[] {
    if (!turno) return [];
    const lancadas = pacote.faltas.get(pessoa.id) ?? [];
    return this.avaliador
      .avaliar({
        horarios: turno.horarios,
        batidas: pacote.batidas.get(pessoa.id) ?? [],
        cobertura: pacote.cobertura,
        asOf,
        deveTrabalhar: (data) => this.deveTrabalhar(pessoa, pacote, data),
      })
      .map((jornada) => ({
        ...jornada,
        colaboradorId: pessoa.id,
        codigo: pessoa.codigo,
        nome: pessoa.nome,
        setorNome: turno.setorNome,
        lancada: lancadas.includes(jornada.data),
        jaBatiaPonto: true,
      }));
  }

  private deveTrabalhar(pessoa: VinculadoPresenca, pacote: PacoteFaltaPonto, data: string): boolean {
    const fora = [...(pacote.suspensoes.get(pessoa.id) ?? []), ...(pacote.descartadas.get(pessoa.id) ?? [])];
    return (
      this.calendario.contaComoFalta(data) &&
      this.contavel.conta({ data, dataDesligamento: pessoa.dataDesligamento }) &&
      !fora.includes(data) &&
      !(pacote.ferias.get(pessoa.id) ?? []).some((periodo) => this.ferias.cobre(periodo, data))
    );
  }

  /** Só quem está sem batida precisa da consulta ao histórico. */
  private async comHistorico(avaliacoes: AvaliacaoPontoPessoa[]): Promise<AvaliacaoPontoPessoa[]> {
    return Promise.all(
      avaliacoes.map(async (item) =>
        item.bateu
          ? item
          : { ...item, jaBatiaPonto: await this.store.jaBatiaAntes(item.colaboradorId, item.inicio) },
      ),
    );
  }
}
