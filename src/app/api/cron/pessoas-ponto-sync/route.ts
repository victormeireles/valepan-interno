import { NextResponse } from 'next/server';
import { pessoasPontoSyncService } from '@/lib/services/pessoas-ponto-sync-service';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const resultado = await pessoasPontoSyncService.executar();
  return NextResponse.json({ success: true, ...resultado });
}
