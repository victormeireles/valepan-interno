import type { BarraDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade-serie';
import { ROTULO_TIPO_NAO_CONFORMIDADE } from '@/domain/controle-mofo/controle-mofo-nao-conformidade';

export class ControleMofoDurabilidadeDetalhe {
  partes(barra: BarraDurabilidade): { produto: string; data: string; miolo: string } {
    return {
      produto: barra.produtoNome,
      data: this.data(barra.dataProducao),
      miolo: barra.resultado === 'conforme' ? this.conforme(barra.dias) : this.fechado(barra),
    };
  }

  frase(barra: BarraDurabilidade): string {
    const { produto, data, miolo } = this.partes(barra);
    return `${produto} · ${data} · ${miolo}`;
  }

  private conforme(dias: number): string {
    if (dias === 0) return 'lançado hoje';
    if (dias === 1) return 'já dura 1 dia';
    return `já dura ${dias} dias`;
  }

  private fechado(barra: BarraDurabilidade): string {
    if (barra.resultado === 'conforme') return '';
    const dias = barra.dias === 1 ? '1 dia' : `${barra.dias} dias`;
    return `${dias} · ${ROTULO_TIPO_NAO_CONFORMIDADE[barra.resultado]}`;
  }

  private data(iso: string): string {
    const [ano, mes, dia] = iso.split('-');
    return `${dia}/${mes}/${ano}`;
  }
}
