import type { MarcaPeriodo, PeriodoMarcado } from '@/domain/pessoas/falta-periodo-marca';

const MARCA: Record<MarcaPeriodo, { letra: string; rotulo: string; classe: string }> = {
  advertencia: { letra: 'A', rotulo: 'Advertência', classe: 'bg-amber-100 text-amber-800' },
  suspensao: { letra: 'S', rotulo: 'Suspensão', classe: 'bg-danger-bg text-danger-fg' },
  justificada: { letra: 'J', rotulo: 'Justificada', classe: 'bg-success-bg text-success-fg' },
  justa_causa: { letra: 'JC', rotulo: 'Justa causa', classe: 'bg-brand-vinho text-white' },
  nenhuma: { letra: 'X', rotulo: 'Sem medida', classe: 'bg-stone-100 text-stone-700' },
};

export function FaltaDatasMarca({ periodos }: { periodos: PeriodoMarcado[] }) {
  if (periodos.length === 0) return null;
  return (
    <>
      {periodos.map((periodo, index) => (
        <PeriodoComMarca key={`${periodo.marca}-${periodo.rotulo}-${index}`} periodo={periodo} />
      ))}
    </>
  );
}

function PeriodoComMarca({ periodo }: { periodo: PeriodoMarcado }) {
  const marca = MARCA[periodo.marca];
  return (
    <span className="whitespace-nowrap">
      <span className="text-stone-300" aria-hidden="true"> · </span>
      <span className="inline-flex items-center gap-1 align-middle">
        <span className="font-mono tabular-nums text-stone-800">{periodo.rotulo}</span>
        <span className="inline-flex items-center gap-1">
          <span className="sr-only">{marca.rotulo}</span>
          <span
            title={marca.rotulo}
            aria-hidden="true"
            className={[
              'inline-flex h-4 min-w-4 items-center justify-center rounded-md px-1',
              'text-xs font-semibold leading-none',
              marca.classe,
            ].join(' ')}
          >
            {marca.letra}
          </span>
          <SeloAnexo anexo={periodo.anexo} />
        </span>
      </span>
    </span>
  );
}

function SeloAnexo({ anexo }: { anexo: boolean }) {
  if (!anexo) return <span className="sr-only">Sem anexo</span>;
  return (
    <span
      role="img"
      aria-label="Com anexo"
      title="Com anexo"
      className="inline-flex h-4 w-4 items-center justify-center rounded-md bg-amber-100 text-amber-800"
    >
      <span aria-hidden="true" className="material-icons text-[12px] leading-none">
        image
      </span>
    </span>
  );
}
