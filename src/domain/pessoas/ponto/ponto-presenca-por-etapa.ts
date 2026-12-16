import { PontoEtapaSetor, type PontoAreaPainel, type PontoEtapaPainel } from './ponto-etapa-setor';
import { PresencaSetorResumidor, type PresencaSetorItem, type PresencaSetorResumo } from './presenca-setor-resumo';
import type { PresencaSituacaoResultado } from './presenca-situacao';

export type PresencaEtapaItem = PresencaSetorItem &
  Pick<PresencaSituacaoResultado, 'conferirSaida'> & { setorCodigo: string | null };

export type PresencaEtapaResumo = Omit<PresencaSetorResumo, 'setorNome'> & {
  etapa: PontoEtapaPainel;
  area: PontoAreaPainel;
  /** Quem divide o ritmo: fora do intervalo e sem saída a conferir. */
  trabalhando: number;
  /** Momento do último ponto lido, só quando já está velho. */
  desatualizadoDesde: string | null;
};

const VAZIO = { esperados: 0, noTurno: 0, foraDoHorario: 0, intervalo: 0, atrasados: 0 };

/** Mesma contagem da tela Presença, restrita ao setor de cada etapa do painel. */
export class PontoPresencaPorEtapa {
  constructor(private readonly resumidor = new PresencaSetorResumidor()) {}

  resumir(itens: PresencaEtapaItem[], desatualizadoDesde: string | null): PresencaEtapaResumo[] {
    return PontoEtapaSetor.entradas.map(({ etapa, area, codigo }) => {
      const doSetor = itens.filter((item) => item.setorCodigo === codigo);
      const { esperados, noTurno, foraDoHorario, intervalo, atrasados } = this.resumidor.resumir(doSetor)[0] ?? VAZIO;
      return {
        etapa,
        area,
        esperados,
        noTurno,
        foraDoHorario,
        intervalo,
        atrasados,
        trabalhando: doSetor.filter((item) => item.situacao === 'presente' && !item.conferirSaida).length,
        desatualizadoDesde,
      };
    });
  }
}
