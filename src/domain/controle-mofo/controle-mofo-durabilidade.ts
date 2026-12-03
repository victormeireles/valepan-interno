import type { SituacaoPacote } from './controle-mofo-fila';

const DATA = 'Data inválida';
const FOTO = 'Foto muito grande. Máximo de 4 MB.';
const LIMITE = 4 * 1024 * 1024;

export class ControleMofoDurabilidade {
  idade(dataProducao: string, hoje: string): number {
    return this.dias(dataProducao, hoje);
  }

  durabilidade(
    situacao: SituacaoPacote,
    dataProducao: string,
    dataMofo: string | null,
  ): number | null {
    if (situacao !== 'mofou' || !dataMofo) return null;
    return this.dias(dataProducao, dataMofo);
  }

  validarProducao(data: string, hoje: string): string | null {
    if (!this.iso(data) || data > hoje) return DATA;
    return null;
  }

  validarMofo(dataMofo: string, dataProducao: string, hoje: string): string | null {
    if (!this.iso(dataMofo) || dataMofo > hoje || dataMofo < dataProducao) return DATA;
    return null;
  }

  validarFoto(bytes: number): string | null {
    return bytes > LIMITE ? FOTO : null;
  }

  private dias(inicio: string, fim: string): number {
    const a = Date.parse(`${inicio}T12:00:00Z`);
    const b = Date.parse(`${fim}T12:00:00Z`);
    return Math.round((b - a) / 86_400_000);
  }

  private iso(valor: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false;

    const [ano, mes, dia] = valor.split('-').map(Number);
    const data = new Date(`${valor}T12:00:00Z`);
    return (
      !Number.isNaN(data.getTime()) &&
      data.getUTCFullYear() === ano &&
      data.getUTCMonth() + 1 === mes &&
      data.getUTCDate() === dia
    );
  }
}
