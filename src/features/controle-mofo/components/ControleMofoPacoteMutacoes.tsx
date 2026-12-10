'use client';

import type { AvisoMofo, PacoteTela, ProdutoMofoOpcao } from '@/features/controle-mofo/controle-mofo-tipos';
import { ControleMofoDialogo } from './ControleMofoDialogo';
import { ControleMofoEditarPacoteForm } from './ControleMofoEditarPacoteForm';
import { ControleMofoExcluirPacoteForm } from './ControleMofoExcluirPacoteForm';

type Props = {
  editando: PacoteTela | null;
  excluindo: PacoteTela | null;
  hoje: string;
  produtos: ProdutoMofoOpcao[];
  fotos: Record<string, string>;
  onAviso: AvisoMofo;
  onFecharEditar: () => void;
  onFecharExcluir: () => void;
};

export function ControleMofoPacoteMutacoes({
  editando,
  excluindo,
  hoje,
  produtos,
  fotos,
  onAviso,
  onFecharEditar,
  onFecharExcluir,
}: Props) {
  return (
    <>
      {editando ? (
        <ControleMofoDialogo titulo="Editar pacote" onFechar={onFecharEditar}>
          <ControleMofoEditarPacoteForm
            pacote={editando}
            hoje={hoje}
            produtos={produtos}
            fotoUrl={editando.fotoLancamentoPath ? fotos[editando.fotoLancamentoPath] ?? null : null}
            onAviso={onAviso}
            onFechar={onFecharEditar}
          />
        </ControleMofoDialogo>
      ) : null}
      {excluindo ? (
        <ControleMofoDialogo titulo="Excluir pacote" onFechar={onFecharExcluir}>
          <ControleMofoExcluirPacoteForm
            pacote={excluindo}
            onAviso={onAviso}
            onFechar={onFecharExcluir}
          />
        </ControleMofoDialogo>
      ) : null}
    </>
  );
}
