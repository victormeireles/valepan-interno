'use client';

import {
  diaTemObservacao,
  resumoDosPacotes,
  situacaoDoMesmoPao,
  type ReclamacaoDia,
  type SituacaoDoMesmoPao,
} from '@/domain/reclamacoes/reclamacao-dia';
import { formatarDataIsoPtBr } from '@/domain/reclamacoes/reclamacao-data';
import { ControleMofoClimaIcone } from '@/features/controle-mofo/components/ControleMofoClimaIcone';
import { controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';

const MESMO_PAO: Record<SituacaoDoMesmoPao, { texto: string; tom: string }> = {
  mofou: { texto: 'Mesmo pão mofou', tom: 'font-medium text-danger-fg' },
  nao_conforme: { texto: 'Mesmo pão não conforme', tom: 'font-medium text-amber-800' },
  sem_mofo: { texto: 'Mesmo pão sem mofo', tom: 'text-text-muted' },
  nao_acompanhado: { texto: 'Pão não acompanhado', tom: 'text-text-muted' },
};

type Props = {
  dia: ReclamacaoDia | undefined;
  produtoId: string;
  onAbrir: () => void;
};

export default function ReclamacaoDiaCelula({ dia, produtoId, onAbrir }: Props) {
  if (!dia) return <span aria-hidden="true">&nbsp;</span>;
  const clima = controleMofoApresentacao.marcadorClima(dia.clima ?? undefined);
  const mesmoPao = MESMO_PAO[situacaoDoMesmoPao(dia.pacotes, produtoId)];

  return (
    <button
      type="button"
      onClick={onAbrir}
      title={controleMofoApresentacao.legendaClima(clima)}
      aria-label={`Ver o dia de fabricação ${formatarDataIsoPtBr(dia.data)}`}
      className="flex min-h-11 w-full items-center gap-2 rounded-lg px-1 text-left transition-colors hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
    >
      <span className="shrink-0">
        <ControleMofoClimaIcone icone={clima.icone} calor={clima.calor} />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="flex items-center gap-1 text-sm text-text-strong">
          {resumoDosPacotes(dia.pacotes)}
          {diaTemObservacao(dia) ? (
            <span
              className="material-icons text-base text-amber-700"
              role="img"
              aria-label="Tem observação"
            >
              notes
            </span>
          ) : null}
        </span>
        {dia.pacotes.length > 0 ? (
          <span className={`block text-xs ${mesmoPao.tom}`}>{mesmoPao.texto}</span>
        ) : null}
      </span>
    </button>
  );
}
