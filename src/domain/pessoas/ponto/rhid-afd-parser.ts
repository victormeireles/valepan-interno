import { PontoInstanteBrasil } from './ponto-instante-brasil';
import { RhidPis } from './rhid-pis';

export type RhidAfdMarcacao = {
  nsr: number;
  pis: string;
  batidoEm: Date;
};

/** Linha tipo 3 do AFD (Portaria 1510): NSR(9) + tipo + data + hora + PIS(12). */
export class RhidAfdParser {
  constructor(
    private readonly pis = new RhidPis(),
    private readonly instante = new PontoInstanteBrasil(),
  ) {}

  parse(corpo: string): RhidAfdMarcacao[] {
    const texto = this.desembrulhar(corpo);
    const marcas: RhidAfdMarcacao[] = [];
    for (const linha of texto.split(/\r?\n/)) {
      const marca = this.linha(linha);
      if (marca) marcas.push(marca);
    }
    return marcas;
  }

  private linha(linha: string): RhidAfdMarcacao | null {
    if (linha.length < 34 || linha[9] !== '3') return null;
    const nsr = Number(linha.slice(0, 9));
    const pis = this.pis.chave(linha.slice(22, 34));
    if (!Number.isFinite(nsr) || !pis) return null;
    const data = linha.slice(10, 18);
    const hora = linha.slice(18, 22);
    const batidoEm = this.instante.deParede(
      Number(data.slice(4, 8)),
      Number(data.slice(2, 4)),
      Number(data.slice(0, 2)),
      Number(hora.slice(0, 2)),
      Number(hora.slice(2, 4)),
    );
    if (Number.isNaN(batidoEm.getTime())) return null;
    return { nsr, pis, batidoEm };
  }

  private desembrulhar(corpo: string): string {
    const aparado = corpo.trim();
    if (!aparado.startsWith('"')) return aparado;
    try {
      const parsed = JSON.parse(aparado) as unknown;
      return typeof parsed === 'string' ? parsed : aparado;
    } catch {
      return aparado;
    }
  }
}
