import type { Quantidade } from '@/domain/types/inventario';
import {
  criarQuantidadeZerada,
  somarQuantidades,
} from './quantidade-calculo';

export type EntradaSaldoLote = {
  dataFabricacao: string | null;
  quantidade: Quantidade;
};

export type LotePublico = {
  dataFabricacao: string;
  quantidade: Quantidade;
};

export class ConsultaLotesPorData {
  agrupar(entradas: EntradaSaldoLote[]): LotePublico[] {
    return [...this.somar(entradas).entries()]
      .filter(([, quantidade]) => this.temPositivo(quantidade))
      .sort(([esquerda], [direita]) => esquerda.localeCompare(direita))
      .map(([dataFabricacao, quantidade]) => ({ dataFabricacao, quantidade }));
  }

  private somar(entradas: EntradaSaldoLote[]): Map<string, Quantidade> {
    const porData = new Map<string, Quantidade>();
    for (const entrada of entradas) {
      const data = this.dataCalendario(entrada.dataFabricacao);
      if (!data) continue;
      const atual = porData.get(data) ?? criarQuantidadeZerada();
      porData.set(data, somarQuantidades(atual, entrada.quantidade, true));
    }
    return porData;
  }

  private dataCalendario(valor: string | null): string | null {
    const texto = valor?.trim() ?? '';
    const match = texto.match(/^(\d{4}-\d{2}-\d{2})/);
    return match?.[1] ?? null;
  }

  private temPositivo(quantidade: Quantidade): boolean {
    return (
      quantidade.caixas > 0 ||
      quantidade.pacotes > 0 ||
      quantidade.unidades > 0 ||
      quantidade.kg > 0
    );
  }
}
