import type { BadgeTone } from '@/components/ui/Badge';
import { PresencaAtualidade } from '@/domain/pessoas/ponto/presenca-atualidade';
import type { PresencaSituacao } from '@/domain/pessoas/ponto/presenca-situacao';
import type { PresencaPessoa } from '@/lib/services/pessoas-presenca-consulta';

const FUSO = 'America/Sao_Paulo';

const SITUACOES: Record<PresencaSituacao, { rotulo: string; tom: BadgeTone }> = {
  atrasado: { rotulo: 'Atrasado', tom: 'danger' },
  nao_veio: { rotulo: 'Não veio', tom: 'danger' },
  presente: { rotulo: 'Presente', tom: 'success' },
  intervalo: { rotulo: 'Intervalo', tom: 'warning' },
  saiu: { rotulo: 'Saiu', tom: 'neutral' },
  a_iniciar: { rotulo: 'Ainda não entrou', tom: 'outline' },
  ferias: { rotulo: 'Férias', tom: 'neutral' },
  suspenso: { rotulo: 'Suspenso', tom: 'neutral' },
  falta: { rotulo: 'Falta lançada', tom: 'neutral' },
};

/** Textos e cores da presença, num lugar só para todos os blocos da tela. */
export class PresencaExibicao {
  situacao(situacao: PresencaSituacao) {
    return SITUACOES[situacao];
  }

  hora(iso: string): string {
    return new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
  }

  /** Só a hora quando é hoje. Em outro dia, a data evita ler dado antigo como atual. */
  momento(iso: string, agora: string): string {
    const dia = (valor: string) =>
      new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit' }).format(new Date(valor));
    return dia(iso) === dia(agora) ? this.hora(iso) : `${dia(iso)} às ${this.hora(iso)}`;
  }

  turno(pessoa: PresencaPessoa): string {
    return pessoa.turnoInicio && pessoa.turnoFim ? `${pessoa.turnoInicio}–${pessoa.turnoFim}` : 'Sem turno agora';
  }

  ausencia(pessoa: PresencaPessoa): string {
    if (pessoa.minutosAtraso == null) return this.situacao(pessoa.situacao).rotulo;
    return `Atrasado ${new PresencaAtualidade().duracao(pessoa.minutosAtraso)}`;
  }
}
