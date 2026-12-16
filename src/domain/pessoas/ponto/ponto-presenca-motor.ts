import type { PontoTipoBatida } from './ponto-tipo-batida';

export type PontoPresencaStatus = 'sem_entrada' | 'presente' | 'intervalo' | 'saiu';

export type PontoBatidaEstadoInput = {
  batidoEm: Date;
  tipo: PontoTipoBatida;
};

export class PessoasPontoPresencaMotor {
  estado(
    batidas: PontoBatidaEstadoInput[],
    inicioDia: Date,
    asOf: Date,
  ): { status: PontoPresencaStatus; desde: Date | null } {
    const validas = batidas
      .filter((batida) => batida.tipo !== 'ignorar')
      .filter((batida) => batida.batidoEm >= inicioDia && batida.batidoEm <= asOf)
      .sort((a, b) => a.batidoEm.getTime() - b.batidoEm.getTime());
    const ultima = validas.at(-1);
    if (!ultima) return { status: 'sem_entrada', desde: null };
    return { status: this.statusDe(ultima.tipo), desde: ultima.batidoEm };
  }

  private statusDe(tipo: PontoTipoBatida): PontoPresencaStatus {
    if (tipo === 'saida_intervalo') return 'intervalo';
    if (tipo === 'saida') return 'saiu';
    return 'presente';
  }
}
