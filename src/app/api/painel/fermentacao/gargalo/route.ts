import { NextResponse } from 'next/server';
import { gargaloEtapaService } from '@/lib/services/gargalo-etapa-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    // A fermentação não tem etapa anterior: mostra o que ela já mandou e espera o forno.
    return NextResponse.json(await gargaloEtapaService.carregar('forno'));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
