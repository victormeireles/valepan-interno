import type { OrigemEmbalagem, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { EvolucaoEmbalagemDica } from './EvolucaoEmbalagemDica';
import type { LinhaSemana } from './evolucao-semana-linha';
import { origemEmbalagemVazia } from './evolucao-embalagem-fatias';
import type { useEmbalagemDica } from './use-embalagem-dica';

const COLUNAS = 'grid grid-cols-[7.5rem_repeat(3,minmax(0,1fr))_minmax(0,1fr)_minmax(11.5rem,1.5fr)] items-center gap-x-2';
type Dica = ReturnType<typeof useEmbalagemDica>;

type Props = {
  linhas: LinhaSemana[];
  origens: Record<string, OrigemEmbalagem>;
  unidade: UnidadePainel;
  dica: Dica;
};

export function EvolucaoSemanaTabela({ linhas, origens, unidade, dica }: Props) {
  return (
    <div className="mt-3 hidden sm:block">
      <Cabecalho />
      <div className="mt-1">
        {linhas.map((linha) => (
          <Linha key={linha.data} linha={linha} origem={origens[linha.data]} unidade={unidade} dica={dica} />
        ))}
      </div>
    </div>
  );
}

function Cabecalho() {
  return (
    <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">
      <div className={COLUNAS}>
        <span />
        <span className="col-span-3 text-center">Lançado no dia</span>
        <span className="col-span-2 text-center">Ordens do dia</span>
      </div>
      <div className={`${COLUNAS} border-b border-stone-200 py-2`}>
        <span>Dia</span>
        <span className="text-right">Boleados</span>
        <span className="text-right">Assados</span>
        <span className="text-right">Embalados</span>
        <span className="text-right">Pedido</span>
        <span className="text-right">Não produzida</span>
      </div>
    </div>
  );
}

function Linha({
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
      aria-describedby={aberta ? idDica(linha.data) : undefined}
      aria-label={linha.rotulo}
      className={`${COLUNAS} min-h-11 w-full cursor-pointer border-b border-stone-100 px-0 py-2 text-left transition-colors duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-500 motion-reduce:transition-none ${
        aberta ? 'bg-amber-50' : 'hover:bg-stone-50'
      }`}
      onMouseEnter={() => dica.apontar(linha.data)}
      onMouseLeave={dica.sair}
      onFocus={() => dica.apontar(linha.data)}
      onBlur={dica.sair}
      onClick={() => dica.alternar(linha.data)}
    >
      <span className={linha.futuro ? 'text-stone-400' : 'text-stone-800'}>
        <span className={`block text-sm font-semibold uppercase ${linha.parcial ? 'text-amber-800' : ''}`}>{linha.nome}</span>
        <span className="font-mono text-xs tabular-nums text-stone-500">{linha.dataCurta}</span>
      </span>
      <Numero valor={linha.boleados} classe={texto} />
      <Numero valor={linha.assados} classe={texto} />
      <Numero valor={linha.embalados} classe={texto} />
      <Numero valor={linha.pedido} classe={texto} />
      <span className={`whitespace-nowrap text-right text-sm ${linha.alerta ? 'font-medium text-amber-800' : 'text-stone-600'}`}>{linha.naoProduzida}</span>
    </button>
      {aberta ? (
        <EvolucaoEmbalagemDica
          id={idDica(linha.data)}
          className="pointer-events-none absolute top-1/2 right-0 z-20 w-60 -translate-y-1/2"
          origem={origem ?? origemEmbalagemVazia()}
          unidade={unidade}
          dataCurta={linha.dataCurta}
        />
      ) : null}
    </div>
  );
}

function Numero({ valor, classe }: { valor: string; classe: string }) {
  return <span className={`text-right font-mono text-sm tabular-nums ${classe}`}>{valor}</span>;
}

function idDica(data: string): string {
  return `embalagem-tabela-${data}`;
}
