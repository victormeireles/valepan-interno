import type { OrigemEmbalagem, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { formatarInteiro, siglaMedida } from './evolucao-format';
import { fatiasEmbalagem, totalEmbalagem, type FatiaVisivel } from './evolucao-embalagem-fatias';

export function EvolucaoEmbalagemDica({
  origem,
  unidade,
  dataCurta,
  id,
  className,
}: {
  origem: OrigemEmbalagem;
  unidade: UnidadePainel;
  dataCurta: string;
  id: string;
  className: string;
}) {
  const fatias = fatiasEmbalagem(origem, unidade);
  const total = totalEmbalagem(fatias);
  const sigla = siglaMedida(unidade);
  return (
    <span id={id} role="tooltip" className={`block rounded-xl border border-stone-200 bg-white p-3 shadow-md ${className}`}>
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-stone-900">Embalados · {dataCurta}</span>
        <span className="font-mono text-sm font-semibold tabular-nums text-stone-900">
          {formatarInteiro(total)} {sigla}
        </span>
      </span>
      <Barra fatias={fatias} total={total} />
      <span className="mt-2 block space-y-1.5">
        {fatias.map((fatia) => (
          <span key={fatia.rotulo} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex items-center gap-2 text-stone-700">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: fatia.cor }} aria-hidden="true" />
              {fatia.rotulo}
            </span>
            <span className="font-mono tabular-nums font-medium text-stone-900">
              {formatarInteiro(fatia.valor)} {sigla}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

function Barra({ fatias, total }: { fatias: FatiaVisivel[]; total: number }) {
  if (total <= 0) return null;
  return (
    <span className="mt-2 flex h-2 overflow-hidden rounded-full bg-stone-100" aria-hidden="true">
      {fatias.filter((fatia) => fatia.valor > 0).map((fatia) => (
        <span key={fatia.rotulo} style={{ width: `${(fatia.valor / total) * 100}%`, backgroundColor: fatia.cor }} />
      ))}
    </span>
  );
}
