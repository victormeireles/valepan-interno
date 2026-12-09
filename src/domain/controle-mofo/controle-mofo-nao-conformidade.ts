export const TIPOS_NAO_CONFORMIDADE = ['mofo', 'aspecto_visual', 'outro'] as const;
export const LOCAIS_MOFO = ['em_cima', 'lateral', 'embaixo', 'dentro'] as const;

export type TipoNaoConformidade = (typeof TIPOS_NAO_CONFORMIDADE)[number];
export type LocalMofo = (typeof LOCAIS_MOFO)[number];

export const ROTULO_TIPO_NAO_CONFORMIDADE: Record<TipoNaoConformidade, string> = {
  mofo: 'Mofo',
  aspecto_visual: 'Aspecto visual',
  outro: 'Outro',
};

export const ROTULO_LOCAL_MOFO: Record<LocalMofo, string> = {
  em_cima: 'Em cima',
  lateral: 'Na lateral',
  embaixo: 'Embaixo',
  dentro: 'Dentro',
};

const TIPO = 'Escolha o tipo de não conformidade.';
const LOCAL = 'Marque onde mofou.';
const LOCAL_SO_MOFO = 'Local só vale quando o tipo é mofo.';

export class ControleMofoNaoConformidade {
  interpretar(
    tipo: string,
    local: string | null,
  ): { tipo: TipoNaoConformidade; local: LocalMofo | null } {
    const lido = this.ler(tipo, local);
    if (!lido.tipo) throw new Error(TIPO);
    if (lido.tipo === 'mofo' && !lido.local) throw new Error(LOCAL);
    return { tipo: lido.tipo, local: lido.local };
  }

  ler(
    tipo: string | null,
    local: string | null,
  ): { tipo: TipoNaoConformidade | null; local: LocalMofo | null } {
    if (!tipo) return { tipo: null, local: null };
    if (!this.tipo(tipo)) throw new Error(TIPO);
    if (tipo !== 'mofo') {
      if (local) throw new Error(LOCAL_SO_MOFO);
      return { tipo, local: null };
    }
    if (!local) return { tipo, local: null };
    if (!this.local(local)) throw new Error(LOCAL);
    return { tipo, local };
  }

  tipo(valor: string): valor is TipoNaoConformidade {
    return (TIPOS_NAO_CONFORMIDADE as readonly string[]).includes(valor);
  }

  local(valor: string): valor is LocalMofo {
    return (LOCAIS_MOFO as readonly string[]).includes(valor);
  }
}
