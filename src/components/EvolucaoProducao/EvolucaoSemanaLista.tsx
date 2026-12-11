import type { OrigemEmbalagem, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { EvolucaoEmbalagemDica } from './EvolucaoEmbalagemDica';
import { origemEmbalagemVazia } from './evolucao-embalagem-fatias';
import type { LinhaSemana } from './evolucao-semana-linha';
import type { useEmbalagemDica } from './use-embalagem-dica';

type Dica = ReturnType<typeof useEmbalagemDica>;

type Props = {
  linhas: LinhaSemana[];
  origens: Record<string, OrigemEmbalagem>;
  unidade: UnidadePainel;
  dica: Dica;
};

export function EvolucaoSemanaLista({ linhas, origens, unidade, dica }: Props) {
  return (
    <ul className={`mt-3 sm:hidden ${dica.aberta ? 'pb-40' : ''}`}>
      {linhas.map((linha) => (
        <li key={linha.data} className="border-t border-stone-100 first:border-t-0">
          <Dia linha={linha} origem={origens[linha.data]} unidade={unidade} dica={dica} />
        </li>
      ))}
    </ul>
  );
}

function Dia({
  linha,
  origem,
  unidade,
  dica,
}: {
  linha: LinhaSemana;
  origem: OrigemEmbalagem | undefined;
  unidade: UnidadePainel;
  dica: Dica;
}) {
  const aberta = dica.aberta === linha.data;
  const texto = linha.futuro ? 'text-stone-400' : 'text-stone-900';
  return (
    <div className="relative">
    <button
      type="button"
      aria-expanded={aberta}
      aria-describedby={aberta ? `embalagem-lista-${linha.data}` : undefined}
      aria-label={linha.rotulo}
      className={`min-h-11 w-full cursor-pointer px-1 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-500 ${
        aberta ? 'bg-amber-50 shadow-[inset_3px_0_0_#d97706]' : ''
      }`}
      onClick={() => dica.alternar(linha.data)}
    >
      <span className={`text-sm font-semibold uppercase ${linha.parcial ? 'text-amber-800' : linha.futuro ? 'text-stone-400' : 'text-stone-800'}`}>
        {linha.nome} <span className="font-mono font-normal tabular-nums text-stone-500">{linha.dataCurta}</span>
      </span>
      <span className="mt-2 grid grid-cols-3 gap-2">
        <Medida rotulo="Boleados" valor={linha.boleados} classe={texto} />
        <Medida rotulo="Assados" valor={linha.assados} classe={texto} />
        <Medida rotulo="Embalados" valor={linha.embalados} classe={texto} />
      </span>
      <Ordem linha={linha} />
    </button>
      {aberta ? (
        <EvolucaoEmbalagemDica
          id={`embalagem-lista-${linha.data}`}
          className="pointer-events-none absolute top-full right-1 left-1 z-20 mt-1"
          origem={origem ?? origemEmbalagemVazia()}
          unidade={unidade}
          dataCurta={linha.dataCurta}
        />
      ) : null}
    </div>
  );
}

function Ordem({ linha }: { linha: LinhaSemana }) {
  if (!linha.pct) {
    return <span className="mt-2 block text-sm leading-5 text-stone-600">{linha.naoProduzida}</span>;
  }
  const classe = linha.alerta ? 'text-amber-800' : 'text-stone-600';
  return (
    <span className={`mt-2 block text-sm leading-5 ${classe}`}>
      <span className="whitespace-nowrap">Pedido {linha.pedido}</span>
      <span className="whitespace-nowrap"> · não produzida {linha.pct}</span>
      {linha.falta ? <span className="whitespace-nowrap"> · falta {linha.falta}</span> : null}
    </span>
  );
}

function Medida({ rotulo, valor, classe }: { rotulo: string; valor: string; classe: string }) {
  return (
    <span>
      <span className="block text-xs font-semibold uppercase tracking-wide text-stone-500">{rotulo}</span>
      <span className={`font-mono text-sm tabular-nums ${classe}`}>{valor}</span>
    </span>
  );
}
