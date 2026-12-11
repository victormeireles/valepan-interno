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
    locais: readonly string[],
  ): { tipo: TipoNaoConformidade; locais: LocalMofo[] } {
    const lido = this.ler(tipo, locais);
    if (!lido.tipo) throw new Error(TIPO);
    if (lido.tipo === 'mofo' && lido.locais.length === 0) throw new Error(LOCAL);
    return { tipo: lido.tipo, locais: lido.locais };
  }

  ler(
    tipo: string | null,
    locais: readonly string[] | null,
  ): { tipo: TipoNaoConformidade | null; locais: LocalMofo[] } {
    if (!tipo) return { tipo: null, locais: [] };
    if (!this.tipo(tipo)) throw new Error(TIPO);
    const lista = this.ordenar(locais ?? []);
    if (tipo !== 'mofo') {
      if (lista.length > 0) throw new Error(LOCAL_SO_MOFO);
      return { tipo, locais: [] };
    }
    return { tipo, locais: lista };
  }

  tipo(valor: string): valor is TipoNaoConformidade {
    return (TIPOS_NAO_CONFORMIDADE as readonly string[]).includes(valor);
  }

  local(valor: string): valor is LocalMofo {
    return (LOCAIS_MOFO as readonly string[]).includes(valor);
  }

  private ordenar(locais: readonly string[]): LocalMofo[] {
    const vistos = new Set<LocalMofo>();
    for (const valor of locais) {
      if (!valor) continue;
      if (!this.local(valor)) throw new Error(LOCAL);
      vistos.add(valor);
    }
    return LOCAIS_MOFO.filter((local) => vistos.has(local));
  }
}
