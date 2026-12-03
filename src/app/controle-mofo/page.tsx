import ControleMofoPageClient from '@/features/controle-mofo/components/ControleMofoPageClient';
import { ControleMofoTelaLoader } from '@/features/controle-mofo/montar-controle-mofo-tela';
import { InternoAccessManager } from '@/lib/auth/interno-access-manager';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Controle de mofo' };

export default async function ControleMofoPage() {
  const snap = await requireInternoModulo('interno_controle_mofo', 'ler');
  const acesso = new InternoAccessManager();
  const tela = await new ControleMofoTelaLoader().carregar({
    podeEditar: acesso.temModulo(snap, 'interno_controle_mofo', 'editar'),
    podeAdministrar: acesso.temModulo(snap, 'interno_controle_mofo', 'administrar'),
  });

  return <ControleMofoPageClient tela={tela} />;
}
