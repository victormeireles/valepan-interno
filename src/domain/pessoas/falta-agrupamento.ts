import type { MotivoAfastamento } from './afastamento';
import type { SituacaoColaborador } from './situacao-colaborador';

export type FaltaAgrupavel = {
  codigo: string;
  nome: string;
  cancelada: boolean;
  setorNome: string | null;
  turnoNome: string | null;
  situacao: SituacaoColaborador;
  afastamento: MotivoAfastamento | null;
  avisoAtivo: boolean;
};

export type FaltaPessoaLinha = {
  codigo: string;
  nome: string;
  faltas: number;
  setorNome: string | null;
  turnoNome: string | null;
  situacao: SituacaoColaborador;
  afastamento: MotivoAfastamento | null;
  avisoAtivo: boolean;
};

export class FaltaAgrupamento {
  /** Quem só tem dias que não contam continua na lista, com zero faltas. */
  porPessoa<T extends FaltaAgrupavel>(itens: T[], conta: (item: T) => boolean = () => true): FaltaPessoaLinha[] {
    const mapa = new Map<string, FaltaPessoaLinha>();
    for (const item of itens) {
      if (item.cancelada || !item.codigo) continue;
      const soma = conta(item) ? 1 : 0;
      const atual = mapa.get(item.codigo);
      if (atual) {
        atual.faltas += soma;
        continue;
      }
      mapa.set(item.codigo, {
        codigo: item.codigo,
        nome: item.nome,
        faltas: soma,
        setorNome: item.setorNome,
        turnoNome: item.turnoNome,
        situacao: item.situacao,
        afastamento: item.afastamento,
        avisoAtivo: item.avisoAtivo,
      });
    }
    return [...mapa.values()].sort((a, b) => b.faltas - a.faltas || a.nome.localeCompare(b.nome, 'pt-BR'));
  }
}
