'use client';

import { useId, useState } from 'react';
import { ANEL_FOCO, controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { AvisoMofo, ControleMofoTelaDados } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoClimaDiaEditor } from './ControleMofoClimaDiaEditor';
import { ControleMofoCortesForm } from './ControleMofoCortesForm';

type Props = {
  tela: ControleMofoTelaDados;
  onAviso: AvisoMofo;
};

export function ControleMofoClimaFaixa({ tela, onAviso }: Props) {
  const [aberto, setAberto] = useState(false);
  const painelId = useId();
  const diasSemClima = controleMofoApresentacao.diasSemClima(tela.janela, tela.climaPorData);

  return (
    <section className="flex flex-col gap-3" aria-label="Clima">
      <button
        type="button"
        className={`${ANEL_FOCO} flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3 text-left shadow-control`}
        aria-expanded={aberto}
        aria-controls={painelId}
        onClick={() => setAberto((valor) => !valor)}
      >
        <span className="flex min-w-0 flex-col">
          <span className="text-sm font-medium text-stone-800">
            {controleMofoApresentacao.textoBusca(tela.ultimaBuscaEm)}
          </span>
          <span className="font-mono text-sm tabular-nums text-stone-600">
            {controleMofoApresentacao.textoDiasSemClima(diasSemClima.length)}
          </span>
        </span>
        <span className="material-icons text-stone-500" aria-hidden="true">
          {aberto ? 'expand_less' : 'expand_more'}
        </span>
      </button>
      {aberto ? (
        <ListaDias
          id={painelId}
          dias={tela.janela}
          tela={tela}
          onAviso={onAviso}
        />
      ) : null}
      {tela.podeAdministrar ? <ControleMofoCortesForm cortes={tela.cortes} onAviso={onAviso} /> : null}
    </section>
  );
}

function ListaDias({
  id,
  dias,
  tela,
  onAviso,
}: {
  id: string;
  dias: readonly string[];
  tela: ControleMofoTelaDados;
  onAviso: AvisoMofo;
}) {
  if (dias.length === 0) {
    return (
      <p id={id} className="rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600 shadow-control">
        Nenhum dia sem clima na janela.
      </p>
    );
  }
  return (
    <div id={id} className="flex flex-col gap-3">
      <p className="text-sm text-stone-600">Dias encerrados dos últimos 30, com clima registrado ou pendente.</p>
      {dias.map((data) => (
        <ControleMofoClimaDiaEditor
          key={data}
          data={data}
          dia={tela.climaPorData[data]}
          podeEditar={tela.podeEditar}
          onAviso={onAviso}
        />
      ))}
    </div>
  );
}
