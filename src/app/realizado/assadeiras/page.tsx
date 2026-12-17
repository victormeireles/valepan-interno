import { AssadeirasLocalizacaoPainel } from '@/features/assadeiras-localizacao/AssadeirasLocalizacaoPainel';
import { requireInternoQualquerModulo } from '@/lib/auth/require-interno-modulo';
import { MODULOS_ASSADEIRAS_LOCALIZACAO } from '@/lib/auth/modulos-assadeiras-localizacao';
import { assadeirasLocalizacaoService } from '@/lib/services/assadeiras-localizacao-service';

export const dynamic = 'force-dynamic';

export default async function AssadeirasLocalizacaoPage() {
  await requireInternoQualquerModulo(MODULOS_ASSADEIRAS_LOCALIZACAO, 'ler');
  const localizacao = await assadeirasLocalizacaoService.carregar();
  return (
    <AssadeirasLocalizacaoPainel
      localizacao={localizacao}
      atualizadoEm={new Date().toISOString()}
    />
  );
}
