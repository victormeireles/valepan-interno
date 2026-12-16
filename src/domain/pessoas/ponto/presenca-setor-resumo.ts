import type { PresencaSituacaoResultado } from './presenca-situacao';

export type PresencaSetorItem = Pick<PresencaSituacaoResultado, 'situacao' | 'esperado'> & {
  setorNome: string;
  setorOrdem: number;
};

export type PresencaSetorResumo = {
  setorNome: string;
  esperados: number;
  /** Esperados que estão no setor, contando quem está no intervalo. */
  noTurno: number;
  foraDoHorario: number;
  intervalo: number;
  atrasados: number;
};

/** Compara quem está no setor com quem deveria estar, na ordem do Quadro. */
export class PresencaSetorResumidor {
  resumir(itens: PresencaSetorItem[]): PresencaSetorResumo[] {
    const ordenados = [...itens].sort(
      (a, b) => a.setorOrdem - b.setorOrdem || a.setorNome.localeCompare(b.setorNome, 'pt-BR'),
    );
    const mapa = new Map<string, PresencaSetorResumo>();
    for (const item of ordenados) {
      const resumo = mapa.get(item.setorNome) ?? this.vazio(item.setorNome);
      this.somar(resumo, item);
      mapa.set(item.setorNome, resumo);
    }
    return [...mapa.values()];
  }

  emAtividade(resumo: PresencaSetorResumo): boolean {
    return resumo.esperados > 0 || resumo.foraDoHorario > 0;
  }

  private somar(resumo: PresencaSetorResumo, item: PresencaSetorItem): void {
    const noSetor = item.situacao === 'presente' || item.situacao === 'intervalo';
    if (item.esperado) resumo.esperados += 1;
    if (noSetor && item.esperado) resumo.noTurno += 1;
    if (noSetor && !item.esperado) resumo.foraDoHorario += 1;
    if (item.situacao === 'intervalo') resumo.intervalo += 1;
    if (item.situacao === 'atrasado') resumo.atrasados += 1;
  }

  private vazio(setorNome: string): PresencaSetorResumo {
    return { setorNome, esperados: 0, noTurno: 0, foraDoHorario: 0, intervalo: 0, atrasados: 0 };
  }
}
