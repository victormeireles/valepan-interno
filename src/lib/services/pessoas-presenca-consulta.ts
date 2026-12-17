import type { SupabaseClient } from '@supabase/supabase-js';
import { FeriasPeriodo } from '@/domain/pessoas/ferias-periodo';
import { PresencaSetorResumidor, type PresencaSetorResumo } from '@/domain/pessoas/ponto/presenca-setor-resumo';
import {
  PresencaSituacaoClassificador,
  type PresencaSituacaoResultado,
} from '@/domain/pessoas/ponto/presenca-situacao';
import { PessoasPontoFaltaStore } from '@/data/pessoas/ponto/PessoasPontoFaltaStore';
import { PessoasPontoTurnoStore } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';
import { PessoasPresencaStore } from '@/data/pessoas/ponto/PessoasPresencaStore';

export type PresencaPessoa = PresencaSituacaoResultado & {
  codigo: string;
  nome: string;
  setorCodigo: string | null;
  setorNome: string;
  setorOrdem: number;
  desde: string | null;
};

export type PresencaResumo = {
  pessoas: PresencaPessoa[];
  setores: PresencaSetorResumo[];
  sincronizadoEm: string | null;
  agora: string;
  erro: string | null;
  ativosSemVinculo: number;
};

/** Junta presença, turno, férias e faltas no instante da última sincronização. */
export class PessoasPresencaConsulta {
  constructor(
    private readonly client: SupabaseClient,
    private readonly classificador = new PresencaSituacaoClassificador(),
    private readonly setores = new PresencaSetorResumidor(),
    private readonly ferias = new FeriasPeriodo(),
  ) {}

  async ler(agora = new Date()): Promise<PresencaResumo> {
    const store = new PessoasPresencaStore(this.client);
    const [atual, sincronizacao, ativosSemVinculo, turnos] = await Promise.all([
      store.atual(),
      store.sincronizacao(),
      store.ativosSemVinculo(),
      new PessoasPontoTurnoStore(this.client).porColaborador(),
    ]);
    const referencia = sincronizacao.batidasEm ? new Date(sincronizacao.batidasEm) : agora;
    const ausencias = await new PessoasPontoFaltaStore(this.client).ausencias(
      atual.map((pessoa) => pessoa.colaboradorId),
      referencia,
    );
    const pessoas = atual
      .map(({ colaboradorId, status, ...pessoa }): PresencaPessoa => {
        const periodos = ausencias.ferias.get(colaboradorId) ?? [];
        return {
          ...pessoa,
          ...this.classificador.classificar({
            status,
            horarios: turnos.get(colaboradorId)?.horarios ?? [],
            faltas: ausencias.faltas.get(colaboradorId) ?? [],
            suspensoes: ausencias.suspensoes.get(colaboradorId) ?? [],
            emFerias: (data) => periodos.some((periodo) => this.ferias.cobre(periodo, data)),
            referencia,
          }),
        };
      })
      .sort((a, b) => a.setorOrdem - b.setorOrdem || a.nome.localeCompare(b.nome, 'pt-BR'));
    return {
      pessoas,
      setores: this.setores.resumir(pessoas),
      sincronizadoEm: sincronizacao.batidasEm,
      agora: agora.toISOString(),
      erro: sincronizacao.erro,
      ativosSemVinculo,
    };
  }
}
