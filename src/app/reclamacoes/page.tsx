import {
  getReclamacaoPainel,
  listReclamacaoFormOpcoes,
  listReclamacoes,
} from '@/app/actions/reclamacao-actions';
import { InternoAccessManager } from '@/lib/auth/interno-access-manager';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';
import { hojeSaoPauloIso } from '@/domain/insumos/insumo-compra-data-offset';
import { reclamacaoFiltroPadrao } from '@/domain/reclamacoes/reclamacao-filtro';
import ReclamacoesPageClient from '@/features/reclamacoes/components/ReclamacoesPageClient';

export const dynamic = 'force-dynamic';

export default async function ReclamacoesPage() {
  const snap = await requireInternoModulo('interno_reclamacoes', 'ler');
  const hoje = hojeSaoPauloIso();
  const filtro = reclamacaoFiltroPadrao(hoje);
  const [itens, opcoes, painel] = await Promise.all([
    listReclamacoes(filtro),
    listReclamacaoFormOpcoes(),
    getReclamacaoPainel(filtro),
  ]);

  return (
    <ReclamacoesPageClient
      initialItens={itens}
      initialPainel={painel}
      opcoes={opcoes}
      hoje={hoje}
      podeVerDias={new InternoAccessManager().temModulo(snap, 'interno_controle_mofo', 'ler')}
    />
  );
}
