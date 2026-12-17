import type { PresencaSituacao } from '@/domain/pessoas/ponto/presenca-situacao';
import type { PresencaPessoa } from '@/lib/services/pessoas-presenca-consulta';

export type PresencaFiltroId = 'no_setor' | 'a_iniciar' | 'sairam' | 'ausentes' | 'todos';

export const PRESENCA_FILTROS: readonly { id: PresencaFiltroId; rotulo: string }[] = [
  { id: 'no_setor', rotulo: 'No setor' },
  { id: 'a_iniciar', rotulo: 'Ainda não entraram' },
  { id: 'sairam', rotulo: 'Saíram' },
  { id: 'ausentes', rotulo: 'Ausentes' },
  { id: 'todos', rotulo: 'Todos' },
];

const SITUACOES: Record<Exclude<PresencaFiltroId, 'todos'>, readonly PresencaSituacao[]> = {
  no_setor: ['presente', 'intervalo'],
  a_iniciar: ['a_iniciar'],
  sairam: ['saiu'],
  ausentes: ['atrasado', 'nao_veio', 'ferias', 'suspenso', 'falta'],
};

export class PresencaFiltro {
  doSetor(pessoas: PresencaPessoa[], setor: string | null): PresencaPessoa[] {
    return setor ? pessoas.filter((pessoa) => pessoa.setorNome === setor) : pessoas;
  }

  porSituacao(pessoas: PresencaPessoa[], filtro: PresencaFiltroId): PresencaPessoa[] {
    if (filtro === 'todos') return pessoas;
    return pessoas.filter((pessoa) => SITUACOES[filtro].includes(pessoa.situacao));
  }

  porNome(pessoas: PresencaPessoa[], termo: string): PresencaPessoa[] {
    const alvo = this.normalizar(termo);
    return pessoas.filter((pessoa) => this.normalizar(`${pessoa.nome} ${pessoa.codigo}`).includes(alvo));
  }

  private normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
  }
}
