export type FaltaOrigem = 'manual' | 'ponto' | 'suspensao';

export type SuspensaoDiaLancado = {
  id: string;
  data: string;
  classificacao: string;
  origem: FaltaOrigem;
};

export type SuspensaoPlano = {
  /** Dias sem falta: nascem como suspensão. */
  inserir: string[];
  /** Faltas em aberto nesses dias: passam a ser suspensão. */
  converter: string[];
  /** Dias criados pela suspensão que deixaram de valer. */
  cancelar: string[];
  /** Faltas que já existiam antes da suspensão voltam a ficar pendentes. */
  reabrir: string[];
  /** Dias que alguém já classificou de outro jeito. */
  conflitos: string[];
};

const CONVERSIVEIS = new Set(['pendente', 'suspensao']);

/** Compara os dias pedidos com o que já está lançado, sem gravar nada. */
export class SuspensaoPlanejador {
  planejar(pedidas: string[], vinculadas: SuspensaoDiaLancado[], ocupantes: SuspensaoDiaLancado[]): SuspensaoPlano {
    const idsVinculados = new Set(vinculadas.map((dia) => dia.id));
    const datasVinculadas = new Set(vinculadas.map((dia) => dia.data));
    const avulsas = ocupantes.filter((dia) => pedidas.includes(dia.data) && !idsVinculados.has(dia.id));
    const ocupadas = new Set(avulsas.map((dia) => dia.data));
    // Dia que alguém reclassificou depois já não é da suspensão: fica como está.
    const sobrando = vinculadas.filter(
      (dia) => dia.classificacao === 'suspensao' && !pedidas.includes(dia.data),
    );
    return {
      inserir: pedidas.filter((data) => !datasVinculadas.has(data) && !ocupadas.has(data)),
      converter: avulsas.filter((dia) => CONVERSIVEIS.has(dia.classificacao)).map((dia) => dia.id),
      cancelar: sobrando.filter((dia) => dia.origem === 'suspensao').map((dia) => dia.id),
      reabrir: sobrando.filter((dia) => dia.origem !== 'suspensao').map((dia) => dia.id),
      conflitos: avulsas.filter((dia) => !CONVERSIVEIS.has(dia.classificacao)).map((dia) => dia.data),
    };
  }
}
