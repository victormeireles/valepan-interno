import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import { formatarQuantidade } from '@/domain/producao-perda/producao-perda-quantidade';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import { formatarDiaMes, TEXTO_LISTA_VAZIA } from './perdas-etapas';

type PerdasListaProps = {
  etapa: ProducaoPerdaEtapa;
  perdas: ProducaoPerdaRegistro[];
  onEditar: (perda: ProducaoPerdaRegistro) => void;
  onRemover: (perda: ProducaoPerdaRegistro) => void;
};

const CLASSE_BOTAO_ICONE =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-50 hover:text-stone-900';

function detalhesDaPerda(perda: ProducaoPerdaRegistro, etapa: ProducaoPerdaEtapa): string[] {
  const detalhes: string[] = [perda.turnoNome];
  if (etapa !== 'embalagem' && perda.produtoNome) detalhes.push(perda.produtoNome);
  if (perda.criadoPorNome) detalhes.push(perda.criadoPorNome);
  return detalhes;
}

function LinhaPerda({
  perda,
  etapa,
  onEditar,
  onRemover,
}: { perda: ProducaoPerdaRegistro; etapa: ProducaoPerdaEtapa } & Pick<
  PerdasListaProps,
  'onEditar' | 'onRemover'
>) {
  return (
    <li className="flex min-h-[44px] items-center gap-3 border-b border-stone-100 py-1 pl-4 pr-2 last:border-b-0">
      <span className="w-12 shrink-0 font-mono text-sm tabular-nums text-stone-500">
        {formatarDiaMes(perda.data)}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-stone-700">
        {detalhesDaPerda(perda, etapa).join(' • ')}
      </span>
      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-stone-900">
        {formatarQuantidade(etapa, perda.quantidade)}
      </span>
      <button
        type="button"
        onClick={() => onEditar(perda)}
        aria-label="Editar perda"
        className={CLASSE_BOTAO_ICONE}
      >
        <span className="material-icons text-xl" aria-hidden="true">
          edit
        </span>
      </button>
      <button
        type="button"
        onClick={() => onRemover(perda)}
        aria-label="Remover perda"
        className={CLASSE_BOTAO_ICONE}
      >
        <span className="material-icons text-xl" aria-hidden="true">
          delete
        </span>
      </button>
    </li>
  );
}

export default function PerdasLista({ etapa, perdas, onEditar, onRemover }: PerdasListaProps) {
  return (
    <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
      {perdas.length === 0 ? (
        <p className="px-4 py-8 text-center text-sm text-stone-500">{TEXTO_LISTA_VAZIA}</p>
      ) : (
        <ul>
          {perdas.map((perda) => (
            <LinhaPerda
              key={perda.id}
              perda={perda}
              etapa={etapa}
              onEditar={onEditar}
              onRemover={onRemover}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
