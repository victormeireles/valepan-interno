import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import { formatarQuantidade } from '@/domain/producao-perda/producao-perda-quantidade';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import { urlMiniaturaPerda } from './perda-foto-url';
import { formatarDiaMes, TEXTO_LISTA_VAZIA } from './perdas-etapas';

type PerdasListaProps = {
  etapa: ProducaoPerdaEtapa;
  perdas: ProducaoPerdaRegistro[];
  onEditar: (perda: ProducaoPerdaRegistro) => void;
  onRemover: (perda: ProducaoPerdaRegistro) => void;
};

const CLASSE_BOTAO_ICONE =
  'inline-flex min-h-11 min-w-11 cursor-pointer touch-manipulation items-center justify-center rounded-xl text-stone-500 hover:bg-stone-50 hover:text-stone-900';

function detalhesDaPerda(perda: ProducaoPerdaRegistro, etapa: ProducaoPerdaEtapa): string[] {
  const detalhes: string[] = [perda.turnoNome];
  if (etapa !== 'embalagem' && perda.produtoNome) detalhes.push(perda.produtoNome);
  if (perda.criadoPorNome) detalhes.push(perda.criadoPorNome);
  return detalhes;
}

function MiniaturaPerda({ fotoId, fotoUrl }: { fotoId: string; fotoUrl: string }) {
  return (
    <a
      href={fotoUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Abrir foto da perda"
      className="block h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-50"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={urlMiniaturaPerda(fotoId)} alt="" className="h-full w-full object-cover" />
    </a>
  );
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
    <li className="border-b border-stone-100 px-3 py-3 last:border-b-0 sm:flex sm:min-h-11 sm:items-center sm:gap-3 sm:px-0 sm:py-1 sm:pl-4 sm:pr-2">
      <div className="flex min-w-0 items-center gap-3 sm:contents">
        <span className="w-12 shrink-0 font-mono text-sm tabular-nums text-stone-500">
          {formatarDiaMes(perda.data)}
        </span>
        {perda.fotoUrl && <MiniaturaPerda fotoId={perda.fotoId} fotoUrl={perda.fotoUrl} />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-stone-700">
            {detalhesDaPerda(perda, etapa).join(' • ')}
          </p>
          {perda.observacao && (
            <p className="truncate text-sm text-stone-500">{perda.observacao}</p>
          )}
        </div>
        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-stone-900">
          {formatarQuantidade(etapa, perda.quantidade)}
        </span>
      </div>
      <div className="mt-2 flex justify-end gap-2 sm:mt-0 sm:contents">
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
      </div>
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
