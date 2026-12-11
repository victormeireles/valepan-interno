import type { UnidadePainel, VolumeDasOrdens } from '@/domain/evolucao-producao/evolucao-tipos';
import { lerFluxoCartoes, type CartaoFluxoLeitura } from './evolucao-fluxo-cartoes';
import type { LeituraVolume } from './evolucao-url';

type Props = {
  atual: VolumeDasOrdens;
  anterior: VolumeDasOrdens;
  unidade: UnidadePainel;
  leitura: LeituraVolume;
  diasAtual: number;
  diasAnterior: number;
};

export function EvolucaoFluxoCartoes({ atual, anterior, unidade, leitura, diasAtual, diasAnterior }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {lerFluxoCartoes(atual, anterior, unidade, leitura, diasAtual, diasAnterior).map((cartao) => (
        <article key={cartao.id} className="flex h-full flex-col rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <Conteudo cartao={cartao} />
        </article>
      ))}
    </div>
  );
}

function Conteudo({ cartao }: { cartao: CartaoFluxoLeitura }) {
  return (
    <>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-500">{cartao.rotulo}</h2>
      <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-stone-900">
        {cartao.numero}
        <span className="ml-1 text-sm font-medium text-stone-500">{cartao.sigla}</span>
      </p>
      <Passagem cartao={cartao} />
      <Variacao cartao={cartao} />
      {cartao.abertas ? <p className="mt-2 text-sm text-stone-500">{cartao.abertas}</p> : null}
    </>
  );
}

function Passagem({ cartao }: { cartao: CartaoFluxoLeitura }) {
  const classe = cartao.perdaAlerta ? 'text-amber-800' : 'text-stone-600';
  return (
    <p className={`mt-2 min-h-5 text-sm leading-5 ${classe}`}>
      {cartao.perda}
      {cartao.falta ? <span className="whitespace-nowrap"> · {cartao.falta}</span> : null}
    </p>
  );
}

function Variacao({ cartao }: { cartao: CartaoFluxoLeitura }) {
  if (cartao.variacao.tipo === 'sem-base') {
    return <p className="mt-2 text-sm font-medium text-stone-500">{cartao.variacao.texto}</p>;
  }
  const classe = cartao.variacao.positiva ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800';
  return <p className={`mt-2 inline-flex rounded-md px-2 py-1 text-sm font-medium ${classe}`}>{cartao.variacao.texto}</p>;
}
