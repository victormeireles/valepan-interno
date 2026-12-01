import type { ProducaoPerdaRegistro } from '@/data/producao-perda/ProducaoPerdaRepository';
import { formatarQuantidade } from '@/domain/producao-perda/producao-perda-quantidade';
import type { ProducaoPerdaEtapa } from '@/domain/producao-perda/producao-perda-types';
import {
  formatarDiaMes,
  TEXTO_LISTA_VAZIA,
  TITULO_POR_ETAPA,
} from './perdas-etapas';

export type PerdasTelaProps = {
  etapa: ProducaoPerdaEtapa;
  hoje: string;
  inicio: string;
  fim: string;
  perdas: ProducaoPerdaRegistro[];
  turnos: { id: string; nome: string }[];
  avisoSetor: string | null;
};

function detalhesDaPerda(perda: ProducaoPerdaRegistro, etapa: ProducaoPerdaEtapa): string[] {
  const detalhes: string[] = [perda.turnoNome];
  if (etapa !== 'embalagem' && perda.produtoNome) detalhes.push(perda.produtoNome);
  if (perda.criadoPorNome) detalhes.push(perda.criadoPorNome);
  return detalhes;
}

function LinhaPerda({ perda, etapa }: { perda: ProducaoPerdaRegistro; etapa: ProducaoPerdaEtapa }) {
  return (
    <li className="flex min-h-[44px] items-center gap-3 border-b border-stone-100 px-4 py-3 last:border-b-0">
      <span className="w-12 shrink-0 font-mono text-sm tabular-nums text-stone-500">
        {formatarDiaMes(perda.data)}
      </span>
      <span className="min-w-0 flex-1 truncate text-sm text-stone-700">
        {detalhesDaPerda(perda, etapa).join(' • ')}
      </span>
      <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-stone-900">
        {formatarQuantidade(etapa, perda.quantidade)}
      </span>
    </li>
  );
}

export default function PerdasTela({ etapa, perdas, avisoSetor }: PerdasTelaProps) {
  return (
    <main className="min-h-screen bg-stone-50">
      <div className="mx-auto w-full max-w-3xl px-4 py-6">
        <h1 className="mb-4 text-2xl font-bold tracking-tight text-stone-900">
          {TITULO_POR_ETAPA[etapa]}
        </h1>
        {avisoSetor && (
          <p
            role="alert"
            className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
          >
            {avisoSetor}
          </p>
        )}
        <section className="overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm">
          {perdas.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-stone-500">{TEXTO_LISTA_VAZIA}</p>
          ) : (
            <ul>
              {perdas.map((perda) => (
                <LinhaPerda key={perda.id} perda={perda} etapa={etapa} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
