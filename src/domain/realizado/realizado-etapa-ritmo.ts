import type { PainelProducaoRitmoEntry } from '@/domain/painel-producao/painel-producao-types';
import {
  entriesFromEmbalagemItems,
  entriesFromEtapaItems,
  realizadoRitmoMediaBuilder,
  ritmoEndCapMs,
} from './realizado-ritmo-media';

type LoteLt = { assadeiras: number; produzidoEm?: string };
type LoteCx = { caixas?: number; producaoUpdatedAt?: string };

type DashboardHora<T> = {
  items: T[];
  comparisonPrev: { date: string; items: T[] } | null;
  comparisonWeek: { date: string; items: T[] };
};

type RitmoFonte = {
  hoje: PainelProducaoRitmoEntry[];
  ontem: PainelProducaoRitmoEntry[];
  semana: PainelProducaoRitmoEntry[];
  dateOntem: string | null;
  selectedDate: string;
};

/** Ritmo atual da tela de realizado, na mesma conta dos cards de média. */
export class RealizadoEtapaRitmo {
  atual(input: {
    selectedDate: string;
    horaCx?: DashboardHora<LoteCx>;
    horaLt?: DashboardHora<LoteLt>;
  }): number {
    if (input.horaLt) {
      return this.deFonte({
        hoje: entriesFromEtapaItems(input.horaLt.items),
        ontem: entriesFromEtapaItems(input.horaLt.comparisonPrev?.items ?? []),
        semana: entriesFromEtapaItems(input.horaLt.comparisonWeek.items),
        dateOntem: input.horaLt.comparisonPrev?.date ?? null,
        selectedDate: input.selectedDate,
      });
    }
    if (input.horaCx) {
      return this.deFonte({
        hoje: entriesFromEmbalagemItems(input.horaCx.items),
        ontem: entriesFromEmbalagemItems(input.horaCx.comparisonPrev?.items ?? []),
        semana: entriesFromEmbalagemItems(input.horaCx.comparisonWeek.items),
        dateOntem: input.horaCx.comparisonPrev?.date ?? null,
        selectedDate: input.selectedDate,
      });
    }
    return 0;
  }

  private deFonte(fonte: RitmoFonte): number {
    return (
      realizadoRitmoMediaBuilder.build({
        hoje: fonte.hoje,
        ontem: fonte.ontem,
        semana: fonte.semana,
        dateOntem: fonte.dateOntem,
        endCapMs: ritmoEndCapMs(fonte.selectedDate),
      })?.ritmo ?? 0
    );
  }
}
