import type { GargaloEtapaId, GargaloEtapaPrazos } from './gargalo-etapa-types';

export class GargaloEtapaCopy {
  static esperando(etapa: GargaloEtapaId): string {
    return etapa === 'forno' ? 'esperando o forno' : 'esperando embalar';
  }

  static prontas(etapa: GargaloEtapaId): string {
    return etapa === 'forno' ? 'já prontas para assar' : 'já prontas para embalar';
  }

  static criterio(etapa: GargaloEtapaId, prazos: GargaloEtapaPrazos): string {
    const origem = etapa === 'forno' ? 'Fermentadas' : 'Assadas';
    return `${origem} nas últimas ${prazos.maximoHoras} h, em OPs abertas. Prontas após ${prazos.prontoMin} min.`;
  }
}
