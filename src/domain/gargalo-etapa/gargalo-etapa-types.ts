/** Etapas que recebem latas de uma etapa anterior (a fermentação é a primeira). */
export type GargaloEtapaId = 'forno' | 'embalagem';

export type GargaloEtapaPrazos = {
  /** Tempo de processo: depois dele a lata está pronta para a etapa. */
  prontoMin: number;
  /** Depois dele a lata não conta mais: é lançamento esquecido. */
  maximoHoras: number;
};

export type GargaloEtapaResumo = {
  etapa: GargaloEtapaId;
  /** Latas que saíram da etapa anterior e ainda não passaram por esta. */
  esperandoLt: number;
  /** Parte das que esperam e já cumpriram o tempo de processo. */
  prontasLt: number;
  prazos: GargaloEtapaPrazos;
};
