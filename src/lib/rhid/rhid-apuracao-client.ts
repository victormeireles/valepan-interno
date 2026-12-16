import { PontoInstanteBrasil } from '@/domain/pessoas/ponto/ponto-instante-brasil';
import type { RhidAuthClient } from './rhid-auth-client';

export type RhidApuracaoMarca = {
  batidoEm: Date;
  classification: string | null;
  afdId: number | null;
};

type Afdt = {
  dateTime?: string;
  _typeClassification?: string;
  idAfd?: number | null;
};

type ApuracaoDia = { listAfdtManutencao?: Afdt[] };

export class RhidApuracaoClient {
  constructor(
    private readonly auth: RhidAuthClient,
    private readonly instante = new PontoInstanteBrasil(),
  ) {}

  async doDia(idPerson: number, data: string): Promise<RhidApuracaoMarca[]> {
    const query = new URLSearchParams({ dataIni: data, dataFinal: data, idPerson: String(idPerson) });
    const texto = await this.auth.getText(`/apuracao_ponto?${query.toString()}`);
    const dias = this.lerDias(texto);
    const marcas: RhidApuracaoMarca[] = [];
    for (const dia of dias) {
      for (const item of dia.listAfdtManutencao ?? []) {
        const marca = this.marca(item);
        if (marca) marcas.push(marca);
      }
    }
    return marcas;
  }

  private lerDias(texto: string): ApuracaoDia[] {
    let parsed: unknown = JSON.parse(texto);
    if (typeof parsed === 'string') parsed = JSON.parse(parsed);
    return Array.isArray(parsed) ? (parsed as ApuracaoDia[]) : [];
  }

  private marca(item: Afdt): RhidApuracaoMarca | null {
    if (!item.dateTime) return null;
    const batidoEm = this.instante.deIsoSemFuso(item.dateTime);
    if (!batidoEm) return null;
    return {
      batidoEm,
      classification: item._typeClassification ?? null,
      afdId: item.idAfd ?? null,
    };
  }
}
