import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import type { PresencaPessoa } from '@/lib/services/pessoas-presenca-consulta';
import { PresencaExibicao } from './presenca-exibicao';

const exibicao = new PresencaExibicao();

/** Quem deveria ter entrado e não entrou: a pergunta que a tela responde primeiro. */
export function PresencaAtencao({ pessoas }: { pessoas: PresencaPessoa[] }) {
  if (pessoas.length === 0) {
    return (
      <Card className="flex items-center gap-3">
        <span className="material-icons text-xl text-success-fg" aria-hidden="true">
          check_circle
        </span>
        <p className="text-sm text-text-strong">Ninguém atrasado ou ausente sem justificativa.</p>
      </Card>
    );
  }
  return (
    <section aria-labelledby="presenca-atencao" className="flex flex-col gap-3">
      <h2 id="presenca-atencao" className="text-base font-semibold text-text-strong">
        Atrasados ou ausentes <span className="font-mono tabular-nums text-danger-fg">{pessoas.length}</span>
      </h2>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {pessoas.map((pessoa) => (
          <li
            key={pessoa.codigo}
            className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border-default bg-surface px-4 py-3 shadow-control"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-text-strong">{pessoa.nome}</p>
              <p className="truncate text-xs text-text-muted">
                {pessoa.setorNome} · <span className="font-mono tabular-nums">{exibicao.turno(pessoa)}</span>
              </p>
            </div>
            <Badge tone="danger">{exibicao.ausencia(pessoa)}</Badge>
          </li>
        ))}
      </ul>
    </section>
  );
}
