'use client';

import { useMemo, type ReactNode } from 'react';
import {
  QuantidadeHoraComProdutos,
  RotuloHoraComProdutos,
} from '@/components/Realizado/dashboard/QuantidadeHoraComProdutos';
import { belowEtapaToolbarStickyTop } from '@/components/ui/page-shell';
import EtapaRitmoMediaCard from '@/components/Realizado/etapa/EtapaRitmoMediaCard';
import EtapaRitmoGargaloLinha from '@/components/Realizado/etapa/EtapaRitmoGargaloLinha';
import type { EtapaDashboardItem } from '@/domain/types/painel-etapa';
import {
  entriesFromEtapaItems,
  realizadoRitmoMediaBuilder,
  ritmoEndCapMs,
} from '@/domain/realizado/realizado-ritmo-media';
import { buildHourlyTrocaMap } from '@/domain/realizado/hourly-distinct-products';
import {
  buildHourlyQuantityMap,
  countQuantityWithoutValidHour,
  cumulativeQuantityUntilHour,
  formatIntPtBrOrDash,
  formatIntervaloHoraBr,
  getQuantityForHour,
  unionHoursWithQuantity,
} from '@/domain/realizado/hourly-quantity-metrics';
import {
  formatWeekdayDayMonthBr,
  formatWeekdayPassadaDayMonthBr,
} from '@/lib/utils/date-utils';

type EtapaHourlyDashboardProps = {
  selectedDate: string;
  unitLabel: string;
  unitName: string;
  items: EtapaDashboardItem[];
  comparisonPrev: { date: string; items: EtapaDashboardItem[] } | null;
  comparisonWeek: { date: string; items: EtapaDashboardItem[] };
  gargalo?: ReactNode;
};

function itemsToHourlyEntries(items: EtapaDashboardItem[]) {
  return items
    .filter((item) => item.assadeiras > 0)
    .map((item) => ({
      quantity: item.assadeiras,
      timestamp: item.produzidoEm,
      produtoId: item.produtoId,
    }));
}

function HourAccumColumnSubheads() {
  const subCls = 'text-[11px] font-normal leading-none text-text-muted sm:text-xs';
  return <RotuloHoraComProdutos className={subCls} />;
}

function HourColumnHeader({
  title,
  emphasis = 'secondary',
}: {
  title: string;
  emphasis?: 'primary' | 'secondary';
}) {
  return (
    <div className="flex w-full flex-col items-end gap-0.5 leading-tight">
      <span
        className={[
          'text-[13px] leading-snug sm:text-sm',
          emphasis === 'primary'
            ? 'font-semibold text-amber-800'
            : 'font-medium text-text-muted',
        ].join(' ')}
      >
        {title}
      </span>
      <HourAccumColumnSubheads />
    </div>
  );
}

function HourAccumPair({
  map,
  productMap,
  hour,
  emphasis,
  unitLabel,
}: {
  map: Map<number, number>;
  productMap: Map<number, number>;
  hour: number;
  emphasis: 'primary' | 'secondary';
  unitLabel: string;
}) {
  const qtyHour = getQuantityForHour(map, hour);
  const qtyAccum = cumulativeQuantityUntilHour(map, hour);
  const trocas = productMap.get(hour) ?? 0;
  const hourClass =
    emphasis === 'primary' ? 'font-semibold text-amber-800' : 'font-medium text-stone-700';
  const acumClass = emphasis === 'primary' ? 'text-text-muted' : 'text-stone-400';
  const trocasLabel = trocas > 0 ? `${trocas} ${trocas === 1 ? 'troca' : 'trocas'}, ` : '';

  return (
    <div
      aria-label={`${trocasLabel}${qtyHour} ${unitLabel} nesta hora, ${qtyAccum} ${unitLabel} acumulados até este intervalo`}
    >
      <QuantidadeHoraComProdutos
        produtos={trocas}
        quantidade={qtyHour}
        acumulado={qtyAccum}
        quantidadeClassName={hourClass}
        acumuladoClassName={acumClass}
      />
    </div>
  );
}

export default function EtapaHourlyDashboard({
  selectedDate,
  unitLabel,
  unitName,
  items,
  comparisonPrev,
  comparisonWeek,
  gargalo = null,
}: EtapaHourlyDashboardProps) {
  const entriesDay = useMemo(() => itemsToHourlyEntries(items), [items]);
  const entriesPrev = useMemo(
    () => itemsToHourlyEntries(comparisonPrev?.items ?? []),
    [comparisonPrev],
  );
  const entriesWeek = useMemo(
    () => itemsToHourlyEntries(comparisonWeek.items),
    [comparisonWeek],
  );
  const mapDay = useMemo(() => buildHourlyQuantityMap(entriesDay), [entriesDay]);
  const mapPrev = useMemo(() => buildHourlyQuantityMap(entriesPrev), [entriesPrev]);
  const mapWeek = useMemo(() => buildHourlyQuantityMap(entriesWeek), [entriesWeek]);
  const productsDay = useMemo(() => buildHourlyTrocaMap(entriesDay), [entriesDay]);
  const productsPrev = useMemo(() => buildHourlyTrocaMap(entriesPrev), [entriesPrev]);
  const productsWeek = useMemo(() => buildHourlyTrocaMap(entriesWeek), [entriesWeek]);

  const hoursUnion = useMemo(
    () => unionHoursWithQuantity(mapDay, mapPrev, mapWeek),
    [mapDay, mapPrev, mapWeek],
  );

  const semHorario = useMemo(() => countQuantityWithoutValidHour(entriesDay), [entriesDay]);

  const tituloColFiltro = formatWeekdayDayMonthBr(selectedDate);
  const tituloColPrev = comparisonPrev
    ? formatWeekdayDayMonthBr(comparisonPrev.date)
    : null;
  const tituloColD7 = formatWeekdayPassadaDayMonthBr(comparisonWeek.date);

  const ritmoMedia = useMemo(() => {
    const view = realizadoRitmoMediaBuilder.build({
      hoje: entriesFromEtapaItems(items),
      ontem: entriesFromEtapaItems(comparisonPrev?.items ?? []),
      semana: entriesFromEtapaItems(comparisonWeek.items),
      dateOntem: comparisonPrev?.date ?? null,
      endCapMs: ritmoEndCapMs(selectedDate),
    });
    if (!view) return null;
    const delta = (atual: number, base: number) =>
      base > 0 ? Math.round((atual / base - 1) * 100) : null;
    return {
      ...view,
      comparacaoOntem: comparisonPrev
        ? { label: 'Ontem', valor: view.ritmoOntem, delta: delta(view.ritmo, view.ritmoOntem) }
        : null,
      comparacaoSemana: {
        label: 'Semana passada',
        valor: view.ritmoSemana,
        delta: delta(view.ritmo, view.ritmoSemana),
      },
    };
  }, [items, comparisonPrev, comparisonWeek, selectedDate]);

  return (
    <aside
      className={['min-w-0 space-y-3 min-[960px]:sticky', belowEtapaToolbarStickyTop].join(' ')}
      aria-label="Painel de métricas do dia"
    >
      <EtapaRitmoGargaloLinha gargalo={gargalo}>
        {ritmoMedia ? (
          <EtapaRitmoMediaCard
            unitLabel={unitLabel}
            ritmo={ritmoMedia.ritmo}
            horaInicioLabel={ritmoMedia.horaInicioLabel}
            horaFimLabel={ritmoMedia.horaFimLabel}
            comparacaoOntem={ritmoMedia.comparacaoOntem}
            comparacaoSemana={ritmoMedia.comparacaoSemana}
          />
        ) : null}
      </EtapaRitmoGargaloLinha>
      <section
        aria-label={`${unitName} por hora`}
        className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-control"
      >
        {hoursUnion.length === 0 ? (
          <p className="p-4 text-[13px] leading-snug text-text-muted sm:text-[15px]">
            Nenhum lançamento com horário nos dias comparados — nada a listar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] table-fixed border-collapse text-[13px] leading-snug sm:min-w-[40rem] sm:text-[15px]">
              <colgroup>
                <col className="w-[24%]" />
                <col className="w-[25%]" />
                <col className="w-[25%]" />
                <col className="w-[26%]" />
              </colgroup>
              <thead>
                <tr className="border-b border-border-default bg-stone-50">
                  <th
                    scope="col"
                    className="px-3 py-2.5 text-left align-bottom font-medium text-text-muted"
                  >
                    Intervalo
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right align-bottom">
                    <HourColumnHeader title={tituloColFiltro} emphasis="primary" />
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right align-bottom">
                    <HourColumnHeader
                      title={tituloColPrev ?? 'Dia anterior (sem dados)'}
                    />
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right align-bottom">
                    <HourColumnHeader title={tituloColD7} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {hoursUnion.map((hour, i) => {
                  const hasToday = getQuantityForHour(mapDay, hour) > 0;
                  return (
                    <tr
                      key={hour}
                      className={[
                        'border-b border-stone-100 last:border-0',
                        hasToday ? 'bg-amber-50/45' : i % 2 ? 'bg-stone-50/60' : 'bg-surface',
                      ].join(' ')}
                    >
                      <th
                        scope="row"
                        className="px-3 py-2 text-left font-medium tabular-nums text-stone-700"
                      >
                        {formatIntervaloHoraBr(hour)}
                      </th>
                      <td className="px-3 py-2 align-middle">
                        <HourAccumPair
                          map={mapDay}
                          productMap={productsDay}
                          hour={hour}
                          emphasis="primary"
                          unitLabel={unitLabel}
                        />
                      </td>
                      <td className="px-3 py-2 align-middle text-stone-600">
                        {comparisonPrev ? (
                          <HourAccumPair
                            map={mapPrev}
                            productMap={productsPrev}
                            hour={hour}
                            emphasis="secondary"
                            unitLabel={unitLabel}
                          />
                        ) : (
                          <div className="text-right tabular-nums text-stone-400">—</div>
                        )}
                      </td>
                      <td className="px-3 py-2 align-middle">
                        <HourAccumPair
                          map={mapWeek}
                          productMap={productsWeek}
                          hour={hour}
                          emphasis="secondary"
                          unitLabel={unitLabel}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!comparisonPrev && hoursUnion.length > 0 && (
          <p className="px-4 pb-3 text-[13px] leading-snug text-text-muted sm:text-base">
            Não foi encontrado dia anterior com ordens (até 14 dias atrás).
          </p>
        )}
        {semHorario > 0 && (
          <p className="px-4 pb-4 text-[13px] leading-snug text-amber-800 sm:text-base">
            {formatIntPtBrOrDash(semHorario)} {unitLabel}(s) no dia filtrado sem horário de
            registro — não entram na tabela.
          </p>
        )}
      </section>
    </aside>
  );
}
