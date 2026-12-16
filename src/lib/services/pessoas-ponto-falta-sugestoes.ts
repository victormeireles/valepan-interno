import type { SupabaseClient } from '@supabase/supabase-js';
import { CalendarioDiaUtil } from '@/domain/pessoas/calendario-dia-util';
import { FeriasPeriodo } from '@/domain/pessoas/ferias-periodo';
import { PontoFaltaSugestao, type SugestaoFaltaItem } from '@/domain/pessoas/ponto/ponto-falta-sugestao';
import { PessoasPontoFaltaStore, type PacoteFaltaPonto } from '@/data/pessoas/ponto/PessoasPontoFaltaStore';
import { PessoasPontoOperacaoStore } from '@/data/pessoas/ponto/PessoasPontoOperacaoStore';
import type { VinculadoPresenca } from '@/data/pessoas/ponto/PessoasPontoStore';
import { PessoasPontoTurnoStore, type TurnoColaborador } from '@/data/pessoas/ponto/PessoasPontoTurnoStore';
import { addCalendarDaysISO, getBrazilDateISOFromInstant } from '@/lib/utils/date-utils';

export type { SugestaoFaltaItem };

export class PessoasPontoFaltaSugestoes {
  constructor(
    private readonly client: SupabaseClient,
    private readonly motor = new PontoFaltaSugestao(),
    private readonly calendario = new CalendarioDiaUtil(),
    private readonly ferias = new FeriasPeriodo(),
  ) {}

  async listar(asOf = new Date()): Promise<SugestaoFaltaItem[]> {
    const vinculados = await new PessoasPontoOperacaoStore(this.client).vinculados();
    // Sem PIS a batida nunca é encontrada, então a ausência dela não prova falta.
    const pessoas = vinculados.filter((pessoa) => pessoa.situacao === 'ativo' && pessoa.temPis);
    if (pessoas.length === 0) return [];
    const [turnos, pacote] = await Promise.all([
      new PessoasPontoTurnoStore(this.client).porColaborador(),
      new PessoasPontoFaltaStore(this.client).pacote(
        pessoas.map((pessoa) => pessoa.id),
        asOf,
      ),
    ]);
    return pessoas
      .map((pessoa) => this.item(pessoa, turnos.get(pessoa.id), pacote, asOf))
      .filter((item): item is SugestaoFaltaItem => item !== null)
      .sort((a, b) => a.setorNome.localeCompare(b.setorNome, 'pt-BR') || a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  private item(
    pessoa: VinculadoPresenca,
    turno: TurnoColaborador | undefined,
    pacote: PacoteFaltaPonto,
    asOf: Date,
  ): SugestaoFaltaItem | null {
    if (!turno) return null;
    const escolha = this.motor.escolher({
      horarios: turno.horarios,
      ferias: this.datasFerias(pacote.ferias.get(pessoa.id) ?? [], asOf),
      faltas: pacote.faltas.get(pessoa.id) ?? [],
      batidas: pacote.batidas.get(pessoa.id) ?? [],
      cobertura: pacote.cobertura,
      asOf,
      contaComoFalta: (data) => this.calendario.contaComoFalta(data),
    });
    if (!escolha) return null;
    return { codigo: pessoa.codigo, nome: pessoa.nome, setorNome: turno.setorNome, ...escolha };
  }

  private datasFerias(periodos: { inicio: string; volta: string }[], asOf: Date): string[] {
    const hoje = getBrazilDateISOFromInstant(asOf);
    const ontem = addCalendarDaysISO(hoje, -1);
    return [ontem, hoje].filter((data) => periodos.some((periodo) => this.ferias.cobre(periodo, data)));
  }
}
