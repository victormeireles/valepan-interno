import type { EvolucaoPainel, UnidadePainel } from '@/domain/evolucao-producao/evolucao-tipos';
import { rotuloFiltroEvolucao } from './EvolucaoFiltros';
import type { AbaEvolucao, FiltroEvolucaoLocal, LeituraVolume } from './evolucao-url';

type Props = {
  painel: EvolucaoPainel | null;
  filtro: FiltroEvolucaoLocal;
  aba: AbaEvolucao;
  unidade: UnidadePainel;
  leitura: LeituraVolume;
  filtrosAbertos: boolean;
  onAba: (aba: AbaEvolucao) => void;
  onUnidade: (unidade: UnidadePainel) => void;
  onLeitura: (leitura: LeituraVolume) => void;
  onAlternarFiltros: () => void;
};

export function EvolucaoCabecalho({
  painel,
  filtro,
  aba,
  unidade,
  leitura,
  filtrosAbertos,
  onAba,
  onUnidade,
  onLeitura,
  onAlternarFiltros,
}: Props) {
  return (
    <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-1">
          <h1 className="text-xl font-bold tracking-tight text-stone-900">Evolução da Produção</h1>
          <NotaLeitura />
        </div>
        {painel ? (
          <p className="truncate text-sm text-stone-500">
            {painel.rotuloAtual}
            <span className="text-stone-400"> vs </span>
            {painel.rotuloAnterior}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-stone-200 bg-white p-1 shadow-sm" role="tablist">
          <Aba id="volume" ativa={aba} onSelect={onAba} rotulo="Volume" />
          <Aba id="rendimento" ativa={aba} onSelect={onAba} rotulo="Rendimento" />
        </div>
        {aba === 'volume' ? <ChaveLeitura leitura={leitura} onSelect={onLeitura} /> : null}
        <ChaveUnidade unidade={unidade} onSelect={onUnidade} />
        <button
          type="button"
          className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border bg-white px-3 text-sm text-stone-700 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
            filtrosAbertos ? 'border-amber-500' : 'border-stone-200'
          }`}
          aria-expanded={filtrosAbertos}
          onClick={onAlternarFiltros}
        >
          <span className="material-icons text-[18px] text-stone-500" aria-hidden="true">tune</span>
          {rotuloFiltroEvolucao(filtro, painel)}
        </button>
      </div>
    </header>
  );
}

function NotaLeitura() {
  return (
    <details className="relative">
      <summary
        aria-label="Como ler este painel"
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full text-stone-400 hover:text-stone-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 [&::-webkit-details-marker]:hidden"
      >
        <span className="material-icons text-[20px]" aria-hidden="true">info</span>
      </summary>
      <div className="absolute left-0 z-20 mt-1 w-72 rounded-xl border border-stone-200 bg-white p-3 text-sm leading-5 text-stone-700 shadow-md">
        <p>A hora é a do lançamento, quando o lote foi salvo.</p>
        <p className="mt-2">LT, CX ou UN vale para o painel inteiro. A troca usa o fator gravado na ordem.</p>
        <p className="mt-2">
          Os quatro cartões usam as mesmas ordens fechadas. Boleados mostra a OP não produzida. Assados, a perda forno. Embalados, a perda embalagem. O chip colorido compara com o período anterior. Média/dia divide os cartões pelos dias do período e cada semana do gráfico pelos dias dela, com o dia de hoje incluso. Depois das 6h, a fermentação da ordem de ontem fecha.
        </p>
        <p className="mt-2">
          Na semana, lançado no dia é o que foi salvo naquela data. Pedido e não produzida são as ordens daquela data. Na linha, os embalados separam OP do dia, OP anterior e sem OP. A aba Rendimento lista as ordens que não fecham e carrega só quando abre.
        </p>
      </div>
    </details>
  );
}

const LEITURAS: { id: LeituraVolume; rotulo: string }[] = [
  { id: 'media', rotulo: 'Média/dia' },
  { id: 'total', rotulo: 'Total' },
];

function ChaveLeitura({ leitura, onSelect }: { leitura: LeituraVolume; onSelect: (leitura: LeituraVolume) => void }) {
  return (
    <div className="flex rounded-xl border border-stone-200 bg-white p-1 shadow-sm" role="tablist" aria-label="Leitura do período">
      {LEITURAS.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={leitura === item.id}
          className={`min-h-11 cursor-pointer rounded-lg px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
            leitura === item.id ? 'bg-amber-600 text-white' : 'text-stone-600'
          }`}
          onClick={() => onSelect(item.id)}
        >
          {item.rotulo}
        </button>
      ))}
    </div>
  );
}

const UNIDADES: UnidadePainel[] = ['lt', 'cx', 'un'];

function ChaveUnidade({ unidade, onSelect }: { unidade: UnidadePainel; onSelect: (unidade: UnidadePainel) => void }) {
  return (
    <div className="flex rounded-xl border border-stone-200 bg-white p-1 shadow-sm" role="tablist" aria-label="Unidade">
      {UNIDADES.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={unidade === item}
          className={`min-h-11 min-w-11 cursor-pointer rounded-lg px-3 font-mono text-sm font-semibold tabular-nums focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
            unidade === item ? 'bg-amber-600 text-white' : 'text-stone-600'
          }`}
          onClick={() => onSelect(item)}
        >
          {item.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

function Aba({
  id,
  ativa,
  onSelect,
  rotulo,
}: {
  id: AbaEvolucao;
  ativa: AbaEvolucao;
  onSelect: (aba: AbaEvolucao) => void;
  rotulo: string;
}) {
  const selecionada = ativa === id;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selecionada}
      className={`min-h-11 cursor-pointer rounded-lg px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
        selecionada ? 'bg-amber-600 text-white' : 'text-stone-600'
      }`}
      onClick={() => onSelect(id)}
    >
      {rotulo}
    </button>
  );
}
