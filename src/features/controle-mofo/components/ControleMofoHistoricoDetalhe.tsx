'use client';

import type { TipoOlhada } from '@/domain/controle-mofo/controle-mofo-fila';
import {
  ROTULO_LOCAL_MOFO,
  ROTULO_TIPO_NAO_CONFORMIDADE,
} from '@/domain/controle-mofo/controle-mofo-nao-conformidade';
import {
  ROTULO_MOTIVO,
  ROTULO_TIPO_OLHADA,
  controleMofoApresentacao,
} from '@/features/controle-mofo/controle-mofo-apresentacao';
import type { PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';

type Props = {
  pacote: PacoteTela;
};

export function ControleMofoHistoricoDetalhe({ pacote }: Props) {
  return (
    <div className="flex flex-col gap-3 bg-stone-50 px-3 py-3">
      <ul className="flex flex-col gap-2">
        {pacote.olhadas.length === 0 ? (
          <li className="text-sm text-stone-500">Sem olhada.</li>
        ) : (
          pacote.olhadas.map((olhada) => (
            <li key={olhada.id} className="text-sm text-stone-700">
              <span className="font-medium">{ROTULO_TIPO_OLHADA[olhada.tipo]}</span>
              {' · '}
              {olhada.usuarioNome}
              {' · '}
              <span className="font-mono tabular-nums">{controleMofoApresentacao.instante(olhada.olhadoEm)}</span>
              <NotaOlhada pacote={pacote} tipo={olhada.tipo} />
            </li>
          ))
        )}
      </ul>
      <Classificacao pacote={pacote} />
      {pacote.encerramentoMotivo ? (
        <p className="text-sm text-stone-700">Motivo: {ROTULO_MOTIVO[pacote.encerramentoMotivo]}</p>
      ) : null}
    </div>
  );
}

function Classificacao({ pacote }: { pacote: PacoteTela }) {
  if (!pacote.naoConformidadeTipo) return null;
  const tipo = ROTULO_TIPO_NAO_CONFORMIDADE[pacote.naoConformidadeTipo];
  const local = pacote.mofoLocal ? ROTULO_LOCAL_MOFO[pacote.mofoLocal] : null;
  return (
    <p className="text-sm text-stone-700">
      {tipo}
      {local ? ` · ${local}` : ''}
    </p>
  );
}

function NotaOlhada({ pacote, tipo }: { pacote: PacoteTela; tipo: TipoOlhada }) {
  const nota =
    tipo === 'lancamento'
      ? pacote.observacaoLancamento
      : tipo === 'mofo'
        ? pacote.observacaoMofo
        : tipo === 'encerramento'
          ? pacote.observacaoEncerramento
          : null;
  if (!nota) return null;
  return <span className="mt-0.5 block text-stone-600">{nota}</span>;
}

