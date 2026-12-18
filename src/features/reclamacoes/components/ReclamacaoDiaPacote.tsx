import { Badge } from '@/components/ui/Badge';
import { pacoteMofou, type DiaPacote } from '@/domain/reclamacoes/reclamacao-dia';
import { controleMofoApresentacao } from '@/features/controle-mofo/controle-mofo-apresentacao';

type Props = {
  pacote: DiaPacote;
  reclamado: boolean;
};

function contarDias(dias: number): string {
  return dias === 1 ? '1 dia' : `${dias} dias`;
}

function situacaoDoPacote({ situacao, tipo, locais, dias }: DiaPacote): string {
  if (situacao === 'encerrado') return 'Encerrado sem mofo registrado';
  if (situacao === 'em_observacao') {
    return dias == null ? 'Sem mofo' : `Sem mofo há ${contarDias(dias)}`;
  }
  const rotulo = controleMofoApresentacao.rotuloNaoConformidade(tipo, locais) ?? 'Mofo';
  return dias == null ? rotulo : `${rotulo}, com ${contarDias(dias)}`;
}

export default function ReclamacaoDiaPacote({ pacote, reclamado }: Props) {
  return (
    <li className="py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="flex items-center gap-2 font-medium text-text-strong">
          {pacote.produtoNome}
          {reclamado ? <Badge tone="accent">Pão reclamado</Badge> : null}
        </span>
        <span className={pacoteMofou(pacote) ? 'font-medium text-danger-fg' : 'text-text-muted'}>
          {situacaoDoPacote(pacote)}
        </span>
      </div>
      {pacote.observacoes.map((texto, indice) => (
        <p key={indice} className="mt-1 whitespace-pre-wrap text-text-muted">
          {texto}
        </p>
      ))}
    </li>
  );
}
