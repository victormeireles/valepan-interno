'use client';

import { PontoRitmoPessoa } from '@/domain/pessoas/ponto/ponto-ritmo-pessoa';
import type { PresencaEtapaResumo } from '@/domain/pessoas/ponto/ponto-presenca-por-etapa';

type PainelPresencaLinhaProps = {
  equipe: PresencaEtapaResumo;
  ritmo: number;
  unidade: string;
  /** Textos curtos, em uma linha fora do celular; o completo aparece ao passar o mouse. */
  compacta?: boolean;
};

const NUMERO = 'font-mono tabular-nums';

export function PainelPresencaLinha({
  equipe,
  ritmo,
  unidade,
  compacta = false,
}: PainelPresencaLinhaProps) {
  // Com o ponto velho, dividir o ritmo de agora pela equipe de antes daria um número falso.
  const porPessoa = equipe.desatualizadoDesde ? null : new PontoRitmoPessoa().porHora(ritmo, equipe.trabalhando);
  const detalhes = detalhesDaEquipe(equipe, porPessoa, unidade, compacta);

  return (
    <p
      className={[
        'painel-equipe flex items-center text-sm text-text-muted',
        compacta ? 'flex-wrap gap-x-1.5 overflow-hidden whitespace-nowrap sm:flex-nowrap' : 'flex-wrap gap-x-2',
      ].join(' ')}
      title={compacta ? textoCompleto(equipe, porPessoa, unidade) : undefined}
    >
      <span className="material-icons text-base" aria-hidden="true">
        groups
      </span>
      <EquipePrevista equipe={equipe} compacta={compacta} />
      {equipe.atrasados > 0 ? (
        <span className="font-semibold text-danger-fg">
          · {equipe.atrasados} {equipe.atrasados === 1 ? 'atrasado' : 'atrasados'}
        </span>
      ) : null}
      {detalhes.map((texto) => (
        <span key={texto}>· {texto}</span>
      ))}
      {equipe.desatualizadoDesde ? (
        <span className="font-medium text-warning-fg">· ponto de {equipe.desatualizadoDesde}</span>
      ) : null}
    </p>
  );
}

function detalhesDaEquipe(
  equipe: PresencaEtapaResumo,
  porPessoa: number | null,
  unidade: string,
  compacta: boolean,
): string[] {
  const ritmo = porPessoa?.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  return [
    equipe.intervalo > 0 ? `${equipe.intervalo} ${compacta ? 'intervalo' : 'no intervalo'}` : null,
    equipe.foraDoHorario > 0 ? `+${equipe.foraDoHorario} fora do horário` : null,
    ritmo ? `${ritmo} ${unidade}/h${compacta ? '/pessoa' : ' por pessoa'}` : null,
  ].filter((texto) => texto !== null);
}

function textoCompleto(
  equipe: PresencaEtapaResumo,
  porPessoa: number | null,
  unidade: string,
): string {
  return [
    equipe.esperados === 0
      ? 'Ninguém previsto agora'
      : `${equipe.noTurno} de ${equipe.esperados} no setor`,
    equipe.atrasados > 0
      ? `${equipe.atrasados} ${equipe.atrasados === 1 ? 'atrasado' : 'atrasados'}`
      : null,
    ...detalhesDaEquipe(equipe, porPessoa, unidade, false),
    equipe.desatualizadoDesde ? `ponto de ${equipe.desatualizadoDesde}` : null,
  ]
    .filter((texto) => texto !== null)
    .join(' · ');
}

function EquipePrevista({
  equipe,
  compacta,
}: {
  equipe: PresencaEtapaResumo;
  compacta: boolean;
}) {
  if (equipe.esperados === 0) return <span>Ninguém previsto agora</span>;
  return (
    <span>
      <strong className={`${NUMERO} text-text-strong`}>{equipe.noTurno}</strong>
      {compacta ? '/' : ' de '}
      <span className={NUMERO}>{equipe.esperados}</span> no setor
    </span>
  );
}
