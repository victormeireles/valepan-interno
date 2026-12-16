'use client';

import { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import type { PresencaPessoa } from '@/lib/services/pessoas-presenca-consulta';
import { PresencaExibicao } from './presenca-exibicao';
import { PRESENCA_FILTROS, PresencaFiltro, type PresencaFiltroId } from './presenca-filtro';

type Props = {
  pessoas: PresencaPessoa[];
  agora: string;
  setor: string | null;
  onLimparSetor: () => void;
};

const exibicao = new PresencaExibicao();
const filtros = new PresencaFiltro();

export function PresencaLista({ pessoas, agora, setor, onLimparSetor }: Props) {
  const [filtro, setFiltro] = useState<PresencaFiltroId>('no_setor');
  const [termo, setTermo] = useState('');
  const doSetor = useMemo(() => filtros.doSetor(pessoas, setor), [pessoas, setor]);
  // Busca por nome ignora a situação: quem procura alguém quer achar onde quer que esteja.
  const buscando = termo.trim() !== '';
  const visiveis = useMemo(
    () => (buscando ? filtros.porNome(doSetor, termo) : filtros.porSituacao(doSetor, filtro)),
    [buscando, doSetor, termo, filtro],
  );

  return (
    <section aria-labelledby="presenca-pessoas" className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <h2 id="presenca-pessoas" className="text-base font-semibold text-text-strong">
            Pessoas
          </h2>
          {setor ? (
            <Chip active icon="close" onClick={onLimparSetor} aria-label={`Tirar o filtro de ${setor}`}>
              {setor}
            </Chip>
          ) : null}
        </div>
        <div className="w-full sm:w-72">
          <Input
            type="search"
            icon="search"
            placeholder="Buscar por nome ou código"
            aria-label="Buscar por nome ou código"
            value={termo}
            onChange={(event) => setTermo(event.target.value)}
          />
        </div>
      </div>
      {buscando ? null : (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Situação">
          {PRESENCA_FILTROS.map((item) => (
            <Chip key={item.id} active={filtro === item.id} className="border max-sm:h-11" onClick={() => setFiltro(item.id)}>
              {item.rotulo}
              <span className="font-mono tabular-nums">{filtros.porSituacao(doSetor, item.id).length}</span>
            </Chip>
          ))}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-border-default bg-surface shadow-control">
        {visiveis.length === 0 ? (
          <EmptyState icon="groups" title="Ninguém nesta lista" description="Troque a situação, o setor ou a busca." />
        ) : (
          <ul className="divide-y divide-stone-100">
            {visiveis.map((pessoa) => (
              <PessoaLinha key={pessoa.codigo} pessoa={pessoa} agora={agora} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function PessoaLinha({ pessoa, agora }: { pessoa: PresencaPessoa; agora: string }) {
  const { rotulo, tom } = exibicao.situacao(pessoa.situacao);
  return (
    <li className="flex min-h-11 items-center justify-between gap-3 px-4 py-2.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-text-strong">{pessoa.nome}</p>
        <p className="text-xs text-text-muted">
          {pessoa.setorNome} · <span className="font-mono tabular-nums">{exibicao.turno(pessoa)}</span>
        </p>
        {pessoa.conferirSaida ? (
          <p className="text-xs font-medium text-warning-fg">Turno acabou às {pessoa.turnoFim}. Confira a saída.</p>
        ) : null}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row-reverse sm:items-center sm:gap-3">
        <Badge tone={tom}>{rotulo}</Badge>
        {pessoa.desde ? (
          <span className="font-mono text-xs tabular-nums text-text-muted sm:text-sm">
            {exibicao.momento(pessoa.desde, agora)}
          </span>
        ) : null}
      </div>
    </li>
  );
}
