import { listarSugestoesFaltaPonto } from '@/app/actions/pessoas-ponto-falta-actions';
import { lerPresenca } from '@/app/actions/pessoas-presenca-actions';
import { PresencaPainel } from '@/features/pessoas/components/presenca/PresencaPainel';

export const dynamic = 'force-dynamic';

export default async function PessoasPresencaPage() {
  const [resumo, sugestoes] = await Promise.all([lerPresenca(), listarSugestoesFaltaPonto()]);
  return <PresencaPainel resumo={resumo} sugestoes={sugestoes.length} />;
}
