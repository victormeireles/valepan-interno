export type DiaAnexoPeriodo = {
  id: string;
  temAnexo: boolean;
};

export class FaltaAnexoPeriodo {
  paraUltimoDia(dias: DiaAnexoPeriodo[]): { de: string; para: string } | null {
    const primeiro = dias[0];
    const ultimo = dias[dias.length - 1];
    if (!primeiro || !ultimo || primeiro.id === ultimo.id) return null;
    if (!primeiro.temAnexo || ultimo.temAnexo) return null;
    return { de: primeiro.id, para: ultimo.id };
  }
}
