import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { ControleMofoClimaPainelLoader } from '@/features/controle-mofo/montar-controle-mofo-clima-painel';
import OperacaoConfigClient from './OperacaoConfigClient';

export const dynamic = 'force-dynamic';

export default async function OperacaoConfigPage() {
  await requireInternoModulo('interno_config', 'administrar');
  const clima = await new ControleMofoClimaPainelLoader().carregar();
  return <OperacaoConfigClient clima={clima} />;
}
