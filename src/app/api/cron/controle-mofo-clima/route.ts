import { NextResponse } from 'next/server';
import { ControleMofoClimaJob } from '@/lib/services/controle-mofo-clima-job';

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  }

  const resultado = await new ControleMofoClimaJob().executar(new Date());
  return NextResponse.json({ success: true, ...resultado });
}
