import { Suspense } from 'react';
import { EvolucaoEsqueleto } from '@/components/EvolucaoProducao/EvolucaoEsqueleto';
import { EvolucaoProducaoPainel } from '@/components/EvolucaoProducao/EvolucaoProducaoPainel';
import { requireInternoModulo } from '@/lib/auth/require-interno-modulo';

export const dynamic = 'force-dynamic';

export default async function EvolucaoProducaoPage() {
  await requireInternoModulo('interno_painel', 'ler');
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6">
      <Suspense fallback={<EvolucaoEsqueleto />}>
        <EvolucaoProducaoPainel />
      </Suspense>
    </div>
  );
}
