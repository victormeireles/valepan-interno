import { PontoDiaOperacional } from './ponto-dia-operacional';
import { PontoJornadaCalendario, type HorarioTurnoDia } from './ponto-jornada';
import { PontoTipoBatidaResolver, type PontoTipoBatida } from './ponto-tipo-batida';

export type MarcaPonto = { nsr: number; batidoEm: Date };
export type MarcaClassificada = MarcaPonto & { tipo: PontoTipoBatida };

type Grupo = { abertura: number; fim: number | null; marcas: MarcaPonto[] };

/** Classifica as batidas de uma pessoa pela ordem dentro de cada jornada, não do dia civil. */
export class PontoBatidaClassificador {
  constructor(
    private readonly jornadas = new PontoJornadaCalendario(),
    private readonly tipos = new PontoTipoBatidaResolver(),
    private readonly dia = new PontoDiaOperacional(),
  ) {}

  /**
   * `desde` é o início do período baixado. Jornada que abriu antes dele está incompleta:
   * fica de fora para não regravar como entrada uma batida que já era saída.
   */
  classificar(marcas: MarcaPonto[], horarios: HorarioTurnoDia[], desde: Date): MarcaClassificada[] {
    return this.grupos(this.semRepetidas(marcas), horarios)
      .filter((grupo) => grupo.abertura >= desde.getTime())
      .flatMap((grupo) =>
        grupo.marcas.map((marca, indice) => ({
          ...marca,
          tipo: this.tipos.naJornada(indice, marca.batidoEm, grupo.fim),
        })),
      );
  }

  private grupos(marcas: MarcaPonto[], horarios: HorarioTurnoDia[]): Grupo[] {
    const mapa = new Map<number, Grupo>();
    for (const marca of marcas) {
      const jornada = this.jornadas.noInstante(horarios, marca.batidoEm);
      const abertura = jornada?.abertura ?? this.dia.inicio(marca.batidoEm).getTime();
      const grupo = mapa.get(abertura) ?? { abertura, fim: jornada?.fim ?? null, marcas: [] };
      grupo.marcas.push(marca);
      mapa.set(abertura, grupo);
    }
    return [...mapa.values()];
  }

  /** O AFD só tem minutos: duas batidas no mesmo minuto são a mesma para o banco. */
  private semRepetidas(marcas: MarcaPonto[]): MarcaPonto[] {
    const ordenadas = [...marcas].sort(
      (a, b) => a.batidoEm.getTime() - b.batidoEm.getTime() || a.nsr - b.nsr,
    );
    return ordenadas.filter(
      (marca, indice) => marca.batidoEm.getTime() !== ordenadas[indice - 1]?.batidoEm.getTime(),
    );
  }
}
