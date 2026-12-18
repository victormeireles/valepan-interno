'use client';

import { Card } from '@/components/ui/Card';
import { StatTile } from '@/components/ui/StatTile';
import type {
  PainelSemana,
  ReclamacaoBaseData,
  ReclamacaoPainel as Painel,
  ReclamacaoPeriodo,
} from '@/domain/reclamacoes/reclamacao-painel-types';
import ReclamacaoGraficoSemanal from '@/features/reclamacoes/components/ReclamacaoGraficoSemanal';
import ReclamacaoPioresDias from '@/features/reclamacoes/components/ReclamacaoPioresDias';
import {
  contarReclamacoes,
  diaMes,
  formatarCaixas,
  formatarPorMil,
  rotuloPeriodo,
} from '@/features/reclamacoes/reclamacao-painel-format';

type Props = {
  painel: Painel;
  base: ReclamacaoBaseData;
  recorte: ReclamacaoPeriodo | null;
  carregando: boolean;
  onRecorte: (recorte: ReclamacaoPeriodo | null) => void;
};

function detalheDaPiorSemana(semana: PainelSemana | null): string | undefined {
  if (!semana) return undefined;
  return semana.porMil != null
    ? `${formatarPorMil(semana.porMil)} a cada mil caixas embaladas`
    : `${formatarCaixas(semana.caixas)} caixas`;
}

function detalheDoPrincipal({ principal, caixas, reclamacoes }: Painel): string | undefined {
  if (!principal) return undefined;
  const fatia =
    caixas > 0 ? `${Math.round((principal.caixas / caixas) * 100)}% das caixas · ` : '';
  return `${fatia}${principal.reclamacoes} de ${contarReclamacoes(reclamacoes)}`;
}

function Numeros({ painel, base }: Pick<Props, 'painel' | 'base'>) {
  const semQuantidade =
    painel.semQuantidade > 0 ? ` · ${painel.semQuantidade} sem quantidade` : '';

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <StatTile
        label="Caixas reclamadas"
        value={formatarCaixas(painel.caixas)}
        meta={`${contarReclamacoes(painel.reclamacoes)}${semQuantidade}`}
      />
      <StatTile
        label="Principal motivo"
        value={<span className="font-sans text-3xl">{painel.principal?.nome ?? '—'}</span>}
        meta={detalheDoPrincipal(painel)}
      />
      <StatTile
        label={`Pior semana de ${base === 'fabricacao' ? 'fabricação' : 'problema'}`}
        value={painel.piorSemana ? diaMes(painel.piorSemana.inicio) : '—'}
        meta={detalheDaPiorSemana(painel.piorSemana)}
      />
    </div>
  );
}

export default function ReclamacaoPainel({
  painel,
  base,
  recorte,
  carregando,
  onRecorte,
}: Props) {
  return (
    <section
      aria-label="Evolução das reclamações"
      aria-busy={carregando}
      className={`space-y-3 transition-opacity ${carregando ? 'opacity-60' : ''}`}
    >
      <p className="text-sm text-text-muted">
        Evolução por {base === 'fabricacao' ? 'fabricação' : 'data do problema'},{' '}
        {rotuloPeriodo(painel.periodo)}
      </p>
      <Numeros painel={painel} base={base} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <ReclamacaoGraficoSemanal
            semanas={painel.semanas}
            principal={painel.principal?.nome ?? null}
            recorte={recorte}
            onRecorte={onRecorte}
          />
        </Card>
        <Card className="min-w-0">
          <ReclamacaoPioresDias
            dias={painel.pioresDias}
            base={base}
            recorte={recorte}
            onRecorte={onRecorte}
          />
        </Card>
      </div>
    </section>
  );
}
