import { FaltaLancamento } from './falta-lancamento';

export type AjustePeriodo = {
  incluir: string[];
  retirar: string[];
  manter: string[];
};

export class FaltaPeriodoAjuste {
  constructor(private readonly lancamento = new FaltaLancamento()) {}

  separar(atuais: string[], pedidas: string[]): AjustePeriodo {
    const novas = this.lancamento.normalizar(pedidas);
    const base = new Set(atuais);
    const desejadas = new Set(novas);
    return {
      incluir: novas.filter((data) => !base.has(data)),
      retirar: [...base].filter((data) => !desejadas.has(data)).sort(),
      manter: novas.filter((data) => base.has(data)),
    };
  }

  conflitos(incluir: string[], ocupadas: string[]): string[] {
    const ocupado = new Set(ocupadas);
    return incluir.filter((data) => ocupado.has(data));
  }
}
