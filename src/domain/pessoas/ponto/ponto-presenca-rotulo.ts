import type { PontoPresencaStatus } from './ponto-presenca-motor';

export class PontoPresencaRotulo {
  exibir(status: PontoPresencaStatus): string {
    if (status === 'sem_entrada') return 'Sem entrada';
    if (status === 'presente') return 'Presente';
    if (status === 'intervalo') return 'Intervalo';
    return 'Saiu';
  }
}
