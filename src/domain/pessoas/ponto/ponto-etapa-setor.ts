export type PontoEtapaPainel = 'fermentacao' | 'forno' | 'embalagem';

export type PontoAreaPainel = 'ferm' | 'forno' | 'emb';

export type PontoEtapaEntrada = {
  etapa: PontoEtapaPainel;
  area: PontoAreaPainel;
  codigo: string;
};

const ENTRADAS: readonly PontoEtapaEntrada[] = [
  { etapa: 'fermentacao', area: 'ferm', codigo: 'PRO' },
  { etapa: 'forno', area: 'forno', codigo: 'FOR' },
  { etapa: 'embalagem', area: 'emb', codigo: 'EMB' },
];

/** Setor de RH que alimenta cada etapa do painel de produção. */
export class PontoEtapaSetor {
  static readonly entradas = ENTRADAS;

  codigo(etapa: PontoEtapaPainel): string {
    return this.entrada(etapa).codigo;
  }

  porArea(area: PontoAreaPainel): PontoEtapaEntrada {
    const achou = ENTRADAS.find((entrada) => entrada.area === area);
    if (!achou) throw new Error('Etapa de painel desconhecida.');
    return achou;
  }

  private entrada(etapa: PontoEtapaPainel): PontoEtapaEntrada {
    const achou = ENTRADAS.find((entrada) => entrada.etapa === etapa);
    if (!achou) throw new Error('Etapa de painel desconhecida.');
    return achou;
  }
}
