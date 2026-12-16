/** Ritmo da etapa dividido por quem está presente (fora do intervalo). */
export class PontoRitmoPessoa {
  porHora(ritmo: number, presentes: number): number | null {
    if (presentes <= 0 || ritmo <= 0) return null;
    return Math.round((ritmo / presentes) * 10) / 10;
  }
}
