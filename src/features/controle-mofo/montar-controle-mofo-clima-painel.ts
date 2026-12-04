import { ControleMofoCalendario } from '@/domain/controle-mofo/controle-mofo-calendario';
import {
  controleMofoRepository,
  type ControleMofoRepository,
} from '@/data/controle-mofo/ControleMofoRepository';
import type { ClimaDiaLeitura } from '@/data/controle-mofo/controle-mofo-consulta';
import type { ClimaDiaTela, ControleMofoClimaPainel } from './controle-mofo-tipos';

export class ControleMofoClimaPainelLoader {
  constructor(
    private readonly repositorio: ControleMofoRepository = controleMofoRepository,
    private readonly calendario = new ControleMofoCalendario(),
  ) {}

  async carregar(): Promise<ControleMofoClimaPainel> {
    const hoje = this.calendario.dia(new Date());
    const janela = this.calendario.janelaEncerrada(hoje);
    const [cortes, ultimaBuscaEm, clima] = await Promise.all([
      this.repositorio.lerCortes(),
      this.repositorio.lerUltimaBuscaEm(),
      this.repositorio.listarClimaPorDatas(janela),
    ]);
    return {
      janela,
      climaPorData: this.mapa(clima),
      ultimaBuscaEm,
      cortes,
    };
  }

  private mapa(dias: ClimaDiaLeitura[]): Record<string, ClimaDiaTela> {
    return Object.fromEntries(dias.map((dia) => [dia.data, dia]));
  }
}
