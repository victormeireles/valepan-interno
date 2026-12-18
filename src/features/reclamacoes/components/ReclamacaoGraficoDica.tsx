import type { PainelSemana } from '@/domain/reclamacoes/reclamacao-painel-types';
import {
  contarReclamacoes,
  formatarCaixas,
  formatarPorMil,
  rotuloPeriodo,
} from '@/features/reclamacoes/reclamacao-painel-format';

type Props = {
  semana: PainelSemana;
  /** Centro da coluna, de 0 a 1. */
  posicao: number;
};

export default function ReclamacaoGraficoDica({ semana, posicao }: Props) {
  const lado =
    posicao > 0.5
      ? { right: `${(1 - posicao) * 100 + 3}%` }
      : { left: `${posicao * 100 + 3}%` };

  return (
    <div
      role="tooltip"
      style={lado}
      className="pointer-events-none absolute top-0 z-10 w-48 rounded-xl border border-border-default bg-surface p-3 text-xs shadow-md"
    >
      <p className="font-medium text-text-strong">{rotuloPeriodo(semana)}</p>
      <p className="text-text-muted">{contarReclamacoes(semana.reclamacoes)}</p>
      <ul className="mt-2 space-y-1">
        {semana.categorias.map((categoria) => (
          <li key={categoria.nome} className="flex justify-between gap-2">
            <span className="truncate text-text-muted">{categoria.nome}</span>
            <span className="shrink-0 font-mono font-semibold tabular-nums text-text-strong">
              {formatarCaixas(categoria.caixas)} CX
            </span>
          </li>
        ))}
      </ul>
      {semana.porMil != null ? (
        <p className="mt-2 text-text-muted">
          {formatarPorMil(semana.porMil)} a cada mil caixas embaladas
        </p>
      ) : null}
      {semana.aberta ? <p className="mt-1 text-amber-800">Ainda pode subir</p> : null}
    </div>
  );
}
