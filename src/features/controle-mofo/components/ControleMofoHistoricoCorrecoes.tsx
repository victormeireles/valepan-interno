'use client';

import { desfazerNaoConformidadeMofo, reabrirPacoteMofo } from '@/app/actions/controle-mofo-actions';
import type { AvisoMofo, PacoteTela } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoConfirmarCorrecao } from './ControleMofoConfirmarCorrecao';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { ControleMofoEditarNaoConformidadeForm } from './ControleMofoEditarNaoConformidadeForm';

type Props = {
  corrigindo: PacoteTela | null;
  desfazendo: PacoteTela | null;
  reabrindo: PacoteTela | null;
  hoje: string;
  fotos: Record<string, string>;
  onAviso: AvisoMofo;
  onFecharCorrigir: () => void;
  onFecharDesfazer: () => void;
  onFecharReabrir: () => void;
};

export function ControleMofoHistoricoCorrecoes({
  corrigindo,
  desfazendo,
  reabrindo,
  hoje,
  fotos,
  onAviso,
  onFecharCorrigir,
  onFecharDesfazer,
  onFecharReabrir,
}: Props) {
  return (
    <>
      {corrigindo ? (
        <ControleMofoDialogo titulo="Editar não conformidade" onFechar={onFecharCorrigir}>
          <ControleMofoEditarNaoConformidadeForm
            pacote={corrigindo}
            hoje={hoje}
            fotoUrl={urlDa(corrigindo.fotoMofoPath, fotos)}
            onAviso={onAviso}
            onFechar={onFecharCorrigir}
          />
        </ControleMofoDialogo>
      ) : null}
      {desfazendo ? (
        <ControleMofoDialogo titulo="Desfazer não conformidade" onFechar={onFecharDesfazer}>
          <ControleMofoConfirmarCorrecao
            pacote={desfazendo}
            texto="A não conformidade é apagada e o pacote volta para a fila."
            rotulo="Desfazer"
            sucesso="Não conformidade desfeita."
            executar={() => desfazerNaoConformidadeMofo(desfazendo.id)}
            onAviso={onAviso}
            onFechar={onFecharDesfazer}
          />
        </ControleMofoDialogo>
      ) : null}
      {reabrindo ? (
        <ControleMofoDialogo titulo="Cancelar encerramento" onFechar={onFecharReabrir}>
          <ControleMofoConfirmarCorrecao
            pacote={reabrindo}
            texto="O motivo é apagado e o pacote volta para a fila."
            rotulo="Cancelar encerramento"
            sucesso="Encerramento cancelado."
            executar={() => reabrirPacoteMofo(reabrindo.id)}
            onAviso={onAviso}
            onFechar={onFecharReabrir}
          />
        </ControleMofoDialogo>
      ) : null}
    </>
  );
}

function urlDa(path: string | null, fotos: Record<string, string>): string | null {
  if (!path) return null;
  return fotos[path] ?? null;
}
