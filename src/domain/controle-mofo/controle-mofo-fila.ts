import { ControleMofoCalendario } from './controle-mofo-calendario';

export type SituacaoPacote = 'em_observacao' | 'mofou' | 'encerrado';
export type TipoOlhada = 'lancamento' | 'conforme' | 'mofo' | 'encerramento';

export interface OlhadaFila {
  olhadoEm: string;
  tipo: TipoOlhada;
}

export interface PacoteFilaEntrada {
  id: string;
  situacao: SituacaoPacote;
  criadoEm: string;
  olhadas: OlhadaFila[];
}

export interface FilaClassificada {
  atrasados: string[];
  hoje: string[];
  conferidosHoje: string[];
}

export class ControleMofoFila {
  constructor(private readonly calendario = new ControleMofoCalendario()) {}

  classificar(pacotes: PacoteFilaEntrada[], agora: Date): FilaClassificada {
    const hoje = this.calendario.dia(agora);
    const anterior = this.calendario.anteriorUtil(hoje);
    const resultado: FilaClassificada = { atrasados: [], hoje: [], conferidosHoje: [] };

    for (const pacote of pacotes) {
      if (pacote.situacao !== 'em_observacao') continue;

      const dias = new Set(
        pacote.olhadas.map((olhada) => this.calendario.dia(new Date(olhada.olhadoEm))),
      );
      if (dias.has(hoje)) {
        resultado.conferidosHoje.push(pacote.id);
        continue;
      }

      const criado = this.calendario.dia(new Date(pacote.criadoEm));
      if (criado <= anterior && !dias.has(anterior)) resultado.atrasados.push(pacote.id);
      else resultado.hoje.push(pacote.id);
    }

    return resultado;
  }
}
