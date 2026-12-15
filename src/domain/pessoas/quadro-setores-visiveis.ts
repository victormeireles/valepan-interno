import type { QuadroTotaisModo } from './quadro-totais';

type TurnoOperacional = { operacional: boolean };

export class QuadroSetoresVisiveis {
  aplicar<T extends { turnos: TurnoOperacional[] }>(setores: T[], modo: QuadroTotaisModo): T[] {
    if (modo !== 'operacional') return setores;
    return setores.flatMap((setor) => this.somenteOperacional(setor));
  }

  private somenteOperacional<T extends { turnos: TurnoOperacional[] }>(setor: T): T[] {
    const turnos = setor.turnos.filter((turno) => turno.operacional !== false);
    if (turnos.length === 0) return [];
    return [{ ...setor, turnos }];
  }
}
