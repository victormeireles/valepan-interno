import { PresencaSetorResumidor, type PresencaSetorResumo } from '@/domain/pessoas/ponto/presenca-setor-resumo';

type Props = {
  setores: PresencaSetorResumo[];
  selecionado: string | null;
  onSelecionar: (setor: string | null) => void;
};

const resumidor = new PresencaSetorResumidor();

export function PresencaSetores({ setores, selecionado, onSelecionar }: Props) {
  const ativos = setores.filter((setor) => resumidor.emAtividade(setor));
  const parados = setores.filter((setor) => !resumidor.emAtividade(setor));
  return (
    <section aria-labelledby="presenca-setores" className="flex flex-col gap-3">
      <h2 id="presenca-setores" className="text-base font-semibold text-text-strong">
        Setores agora
      </h2>
      {ativos.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
          {ativos.map((setor) => (
            <SetorCartao
              key={setor.setorNome}
              setor={setor}
              ativo={selecionado === setor.setorNome}
              onClick={() => onSelecionar(selecionado === setor.setorNome ? null : setor.setorNome)}
            />
          ))}
        </div>
      ) : null}
      {parados.length > 0 ? (
        <p className="text-sm text-text-muted">
          Sem ninguém previsto agora: {parados.map((setor) => setor.setorNome).join(', ')}.
        </p>
      ) : null}
    </section>
  );
}

function SetorCartao({ setor, ativo, onClick }: { setor: PresencaSetorResumo; ativo: boolean; onClick: () => void }) {
  const temTurno = setor.esperados > 0;
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={[
        'flex min-w-0 flex-col items-start rounded-xl border p-3 text-left shadow-control transition-colors sm:p-4',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
        ativo ? 'border-amber-400 bg-amber-50' : 'border-border-default bg-surface hover:border-stone-300',
      ].join(' ')}
    >
      <span className="w-full truncate text-sm font-semibold text-text-strong">{setor.setorNome}</span>
      <span className="mt-1.5 text-text-muted">
        <span className="font-mono text-2xl font-semibold tabular-nums text-text-strong">
          {temTurno ? setor.noTurno : setor.foraDoHorario}
        </span>
        {temTurno ? (
          <span className="text-sm">
            {' '}
            de <span className="font-mono tabular-nums">{setor.esperados}</span>
          </span>
        ) : null}
      </span>
      <span className="text-xs text-text-muted">{temTurno ? 'previstos no setor' : 'fora do horário'}</span>
      <SetorDetalhes setor={setor} temTurno={temTurno} />
    </button>
  );
}

function SetorDetalhes({ setor, temTurno }: { setor: PresencaSetorResumo; temTurno: boolean }) {
  const extras = [
    setor.intervalo > 0 ? `${setor.intervalo} no intervalo` : null,
    temTurno && setor.foraDoHorario > 0 ? `+${setor.foraDoHorario} fora do horário` : null,
  ].filter(Boolean);
  if (setor.atrasados === 0 && extras.length === 0) return null;
  return (
    <span className="mt-2 flex flex-col gap-0.5 text-xs text-text-muted">
      {setor.atrasados > 0 ? (
        <span className="font-semibold text-danger-fg">
          {setor.atrasados} {setor.atrasados === 1 ? 'atrasado' : 'atrasados'}
        </span>
      ) : null}
      {extras.map((texto) => (
        <span key={texto}>{texto}</span>
      ))}
    </span>
  );
}
