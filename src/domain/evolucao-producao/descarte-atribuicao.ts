import type { OrdemContexto, PerdaBruta } from './evolucao-tipos';

export type DescarteAtribuido = {
  fermentacaoPorOrdem: Map<string, number>;
  fornoPorOrdem: Map<string, number>;
  latasSemOrdem: number;
  kgSemOrdem: number;
};

export class DescarteAtribuicao {
  atribuir(perdas: PerdaBruta[], ordens: OrdemContexto[]): DescarteAtribuido {
    const destino: DescarteAtribuido = {
      fermentacaoPorOrdem: new Map(),
      fornoPorOrdem: new Map(),
      latasSemOrdem: 0,
      kgSemOrdem: 0,
    };
    const latas = new Map<string, number>();
    for (const perda of perdas) this.acumular(perda, latas, destino);
    for (const [chave, quantidade] of latas) this.aplicarGrupo(chave, quantidade, ordens, destino);
    return destino;
  }

  private acumular(perda: PerdaBruta, latas: Map<string, number>, destino: DescarteAtribuido): void {
    if (perda.etapa === 'embalagem') {
      destino.kgSemOrdem += perda.quantidade;
      return;
    }
    if (!perda.produtoId) return;
    const chave = `${perda.etapa}|${perda.data}|${perda.produtoId}`;
    latas.set(chave, (latas.get(chave) ?? 0) + perda.quantidade);
  }

  private aplicarGrupo(
    chave: string,
    latas: number,
    ordens: OrdemContexto[],
    destino: DescarteAtribuido,
  ): void {
    const [etapa, data, produtoId] = chave.split('|');
    const compativeis = ordens.filter((ordem) => ordem.data === data && ordem.produtoId === produtoId);
    const fator = compativeis.length === 1 ? paesPorLata(compativeis[0]) : null;
    if (!fator) {
      destino.latasSemOrdem += latas;
      return;
    }
    const mapa = etapa === 'forno' ? destino.fornoPorOrdem : destino.fermentacaoPorOrdem;
    const ordem = compativeis[0];
    mapa.set(ordem.id, (mapa.get(ordem.id) ?? 0) + Math.round(latas * fator));
  }
}

function paesPorLata(ordem: OrdemContexto): number | null {
  if (ordem.fator.assadeiras <= 0 || ordem.fator.unidades <= 0) return null;
  return ordem.fator.unidades / ordem.fator.assadeiras;
}
