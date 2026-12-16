import { lerVinculosPonto } from '@/app/actions/pessoas-ponto-vinculos-actions';
import { VinculosPainel } from '@/features/pessoas/components/vinculos/VinculosPainel';
import { InternoAccessManager } from '@/lib/auth/interno-access-manager';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';

export const dynamic = 'force-dynamic';

export default async function PessoasPontoVinculosPage() {
  const sessao = await requireInternoModulo('interno_pessoas', 'ler');
  const podeEditar = new InternoAccessManager().temModulo(sessao, 'interno_pessoas', 'editar');
  const dados = await lerVinculosPonto();
  return <VinculosPainel dados={dados} podeEditar={podeEditar} />;
}
