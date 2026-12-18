import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ordenarPacotes,
  produtosSemPacote,
  resumoDosPacotes,
  type ProdutoReclamado,
  type ReclamacaoDia,
} from '@/domain/reclamacoes/reclamacao-dia';
import { ControleMofoClimaIcone } from '@/features/controle-mofo/components/ControleMofoClimaIcone';
import { controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import ReclamacaoDiaPacote from '@/features/reclamacoes/components/ReclamacaoDiaPacote';

type Props = {
  dia: ReclamacaoDia;
  reclamados: ProdutoReclamado[];
};

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-text-strong">{titulo}</h3>
      <div className="mt-1.5 text-sm text-stone-700">{children}</div>
    </section>
  );
}

function Clima({ clima }: Pick<ReclamacaoDia, 'clima'>) {
  const marcador = controleMofoApresentacao.marcadorClima(clima ?? undefined);
  return (
    <div className="flex items-center gap-3 text-sm text-stone-700">
      <span className="shrink-0">
        <ControleMofoClimaIcone icone={marcador.icone} calor={marcador.calor} />
      </span>
      <p>{controleMofoApresentacao.legendaClima(marcador)}</p>
    </div>
  );
}

function Pacotes({ dia, reclamados }: Props) {
  const semPacote = produtosSemPacote(dia.pacotes, reclamados);
  const ids = new Set(reclamados.map((produto) => produto.id));

  if (dia.pacotes.length === 0) {
    return <p>Nenhum pacote desse dia foi acompanhado.</p>;
  }
  return (
    <>
      <p className="font-medium text-text-strong">{resumoDosPacotes(dia.pacotes)}</p>
      {semPacote.length > 0 ? (
        <p className="mt-2 rounded-lg bg-warning-bg px-3 py-2 text-warning-fg">
          Sem pacote do pão reclamado: {semPacote.map((produto) => produto.nome).join(', ')}.
        </p>
      ) : null}
      <ul className="mt-1 divide-y divide-stone-100">
        {ordenarPacotes(dia.pacotes, reclamados).map((pacote) => (
          <ReclamacaoDiaPacote
            key={pacote.id}
            pacote={pacote}
            reclamado={ids.has(pacote.produtoId)}
          />
        ))}
      </ul>
    </>
  );
}

export default function ReclamacaoDiaDetalhe({ dia, reclamados }: Props) {
  return (
    <div className="space-y-5">
      <Clima clima={dia.clima} />
      {dia.contexto ? (
        <Secao titulo="O que houve no dia">
          <p className="whitespace-pre-wrap">{dia.contexto}</p>
        </Secao>
      ) : null}
      <Secao titulo="Pacotes de controle">
        <Pacotes dia={dia} reclamados={reclamados} />
      </Secao>
      {dia.embalagem.length > 0 ? (
        <Secao titulo="Observações da embalagem">
          <ul className="space-y-2">
            {dia.embalagem.map((observacao) => (
              <li key={observacao.id}>
                <span className="font-medium text-text-strong">{observacao.produtoNome}:</span>{' '}
                {observacao.texto}
              </li>
            ))}
          </ul>
        </Secao>
      ) : null}
      <Link
        href="/controle-lotes"
        className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-amber-800 hover:underline"
      >
        Abrir controle de lotes
        <span className="material-icons text-base" aria-hidden="true">
          arrow_forward
        </span>
      </Link>
    </div>
  );
}
