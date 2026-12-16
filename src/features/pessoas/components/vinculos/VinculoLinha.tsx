import type { ReactNode } from 'react';
import type { PessoaDaqui, PessoaDoPonto } from '@/lib/services/pessoas-ponto-vinculos-consulta';

type Props = { pessoa: PessoaDaqui; detalhe?: ReactNode; acoes?: ReactNode; children?: ReactNode };

export function VinculoLinha({ pessoa, detalhe, acoes, children }: Props) {
  return (
    <li className="flex flex-col gap-3 px-4 py-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-strong">{pessoa.nome}</p>
          <p className="text-xs text-text-muted">
            <span className="font-mono">{pessoa.codigo}</span> · {pessoa.setorNome}
          </p>
          {detalhe ? <div className="mt-1.5 text-sm text-text-muted">{detalhe}</div> : null}
        </div>
        {acoes ? <div className="flex shrink-0 flex-wrap gap-2">{acoes}</div> : null}
      </div>
      {children}
    </li>
  );
}

export function PontoNome({ ponto }: { ponto: PessoaDoPonto }) {
  return (
    <>
      <span className="font-medium text-text-strong">{ponto.nome}</span>
      {ponto.departamento ? ` · ${ponto.departamento}` : ''}
      {ponto.ativo ? '' : ' · inativo no RHiD'}
    </>
  );
}
