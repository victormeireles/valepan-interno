export type PontoTipoBatida =
  | 'entrada'
  | 'saida_intervalo'
  | 'volta_intervalo'
  | 'saida'
  | 'ignorar';

const POR_CLASSIFICACAO: Record<string, PontoTipoBatida> = {
  '1': 'entrada',
  '2': 'saida',
  '3': 'saida_intervalo',
  '4': 'volta_intervalo',
};

const PRIMEIRO_CICLO: PontoTipoBatida[] = [
  'entrada',
  'saida_intervalo',
  'volta_intervalo',
  'saida',
];

const MARGEM_SAIDA_MS = 60 * 60 * 1000;

export class PontoTipoBatidaResolver {
  fromClassification(raw: string | number | null | undefined): PontoTipoBatida | null {
    if (raw == null || raw === '') return null;
    return POR_CLASSIFICACAO[String(raw)] ?? null;
  }

  fromSequencia(indice: number): PontoTipoBatida {
    if (indice < PRIMEIRO_CICLO.length) return PRIMEIRO_CICLO[indice];
    return indice % 2 === 0 ? 'volta_intervalo' : 'saida_intervalo';
  }

  /**
   * Corrige a ordem quando falta uma batida. Perto do fim do turno, a 2ª batida é saída, não intervalo.
   * E ninguém volta do intervalo com o turno acabado: aí faltou bater a volta, e esta também é saída.
   */
  naJornada(indice: number, batidoEm: Date, fimTurno: number | null): PontoTipoBatida {
    const tipo = this.fromSequencia(indice);
    if (fimTurno == null) return tipo;
    const instante = batidoEm.getTime();
    if (tipo === 'saida_intervalo' && instante >= fimTurno - MARGEM_SAIDA_MS) return 'saida';
    if (tipo === 'volta_intervalo' && instante >= fimTurno) return 'saida';
    return tipo;
  }
}
