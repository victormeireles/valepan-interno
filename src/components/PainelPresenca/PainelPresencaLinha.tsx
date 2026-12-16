'use client';

import { PontoRitmoPessoa } from '@/domain/pessoas/ponto/ponto-ritmo-pessoa';
import type { PresencaEtapaResumo } from '@/domain/pessoas/ponto/ponto-presenca-por-etapa';

type PainelPresencaLinhaProps = {
  equipe: PresencaEtapaResumo;
  ritmo: number;
  unidade: string;
};

const NUMERO = 'font-mono tabular-nums';

export function PainelPresencaLinha({ equipe, ritmo, unidade }: PainelPresencaLinhaProps) {
  // Com o ponto velho, dividir o ritmo de agora pela equipe de antes daria um número falso.
  const porPessoa = equipe.desatualizadoDesde ? null : new PontoRitmoPessoa().porHora(ritmo, equipe.trabalhando);
  const detalhes = [
    equipe.intervalo > 0 ? `${equipe.intervalo} no intervalo` : null,
    equipe.foraDoHorario > 0 ? `+${equipe.foraDoHorario} fora do horário` : null,
    porPessoa == null
      ? null
      : `${porPessoa.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unidade}/h por pessoa`,
  ].filter((texto) => texto !== null);

  return (
    <p className="painel-equipe flex flex-wrap items-center gap-x-2 text-sm text-text-muted">
      <span className="material-icons text-base" aria-hidden="true">
        groups
      </span>
      <EquipePrevista equipe={equipe} />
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

function EquipePrevista({ equipe }: { equipe: PresencaEtapaResumo }) {
  if (equipe.esperados === 0) return <span>Ninguém previsto agora</span>;
  return (
    <span>
      <strong className={`${NUMERO} text-text-strong`}>{equipe.noTurno}</strong> de{' '}
      <span className={NUMERO}>{equipe.esperados}</span> no setor
    </span>
  );
}
