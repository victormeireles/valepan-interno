import { NextResponse } from 'next/server';
import { gargaloEtapaService } from '@/lib/services/gargalo-etapa-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  try {
    return NextResponse.json(await gargaloEtapaService.carregar('embalagem'));
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
