import type { SituacaoPacote } from '@/domain/controle-mofo/controle-mofo-fila';

export type PacoteBuscavel = {
  produtoNome: string;
  situacao: SituacaoPacote;
  observacaoLancamento: string | null;
  observacaoMofo: string | null;
  observacaoEncerramento: string | null;
  contextoDia?: string | null;
};

export class ControleMofoBuscaTexto {
  nota(pacote: PacoteBuscavel): string | null {
    const bruta = this.notaBruta(pacote);
    const nota = bruta?.trim() ?? '';
    return nota.length > 0 ? nota : null;
  }

  filtrar<T extends PacoteBuscavel>(pacotes: T[], termo: string): T[] {
    const partes = this.partes(termo);
    if (partes.length === 0) return pacotes;
    return pacotes.filter((pacote) => this.combina(pacote, partes));
  }

  textoContagem(quantidade: number): string {
    return quantidade === 1 ? '1 pacote' : `${quantidade} pacotes`;
  }

  textoVazio(): string {
    return 'Nenhum pacote nessa busca. Tente o nome do produto, o detalhe ou o que houve no dia.';
  }

  private combina(pacote: PacoteBuscavel, partes: string[]): boolean {
    const alvo = normalizar([pacote.produtoNome, this.nota(pacote) ?? '', pacote.contextoDia ?? ''].join(' '));
    return partes.every((parte) => alvo.includes(parte));
  }

  private partes(termo: string): string[] {
    return normalizar(termo).split(/\s+/).filter(Boolean);
  }

  private notaBruta(pacote: PacoteBuscavel): string | null {
    if (pacote.situacao === 'mofou') return pacote.observacaoMofo;
    if (pacote.situacao === 'encerrado') return pacote.observacaoEncerramento;
    return pacote.observacaoLancamento;
  }
}

function normalizar(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');
}

export const controleMofoBuscaTexto = new ControleMofoBuscaTexto();
