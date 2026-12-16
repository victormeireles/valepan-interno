import { describe, expect, it } from 'vitest';
import { brazilClockUtcMs } from '@/lib/utils/date-utils';
import { RealizadoEtapaRitmo } from './realizado-etapa-ritmo';

const HOJE = '2026-08-17';
const ONTEM = '2026-08-16';
const SEMANA = '2026-08-10';
const ritmo = new RealizadoEtapaRitmo();

function isoAt(dateISO: string, clock: string): string {
  return new Date(brazilClockUtcMs(dateISO, clock)).toISOString();
}

describe('RealizadoEtapaRitmo', () => {
  it('repete o ritmo dos cards de fermentação/forno', () => {
    expect(
      ritmo.atual({
        selectedDate: HOJE,
        horaLt: {
          items: [
            { assadeiras: 80, produzidoEm: isoAt(HOJE, '06:30') },
            { assadeiras: 80, produzidoEm: isoAt(HOJE, '08:30') },
          ],
          comparisonPrev: {
            date: ONTEM,
            items: [
              { assadeiras: 50, produzidoEm: isoAt(ONTEM, '07:00') },
              { assadeiras: 50, produzidoEm: isoAt(ONTEM, '08:00') },
            ],
          },
          comparisonWeek: {
            date: SEMANA,
            items: [
              { assadeiras: 80, produzidoEm: isoAt(SEMANA, '09:00') },
              { assadeiras: 80, produzidoEm: isoAt(SEMANA, '09:30') },
            ],
          },
        },
      }),
    ).toBe(80);
  });

  it('repete o ritmo dos cards de embalagem', () => {
    expect(
      ritmo.atual({
        selectedDate: HOJE,
        horaCx: {
          items: [
            { caixas: 40, producaoUpdatedAt: isoAt(HOJE, '07:00') },
            { caixas: 40, producaoUpdatedAt: isoAt(HOJE, '09:00') },
          ],
          comparisonPrev: null,
          comparisonWeek: { date: SEMANA, items: [] },
        },
      }),
    ).toBe(40);
  });

  it('não inventa ritmo sem dashboard', () => {
    expect(ritmo.atual({ selectedDate: HOJE })).toBe(0);
  });
});
