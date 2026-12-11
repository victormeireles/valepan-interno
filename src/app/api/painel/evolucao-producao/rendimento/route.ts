import { NextResponse } from 'next/server';
import { consultaDaBusca, evolucaoProducaoService } from '@/lib/services/evolucao-producao-service';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const furos = await evolucaoProducaoService.carregarFuros(consultaDaBusca(new URL(request.url).searchParams));
    return NextResponse.json({ furos });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    const status = message.startsWith('Período') ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
