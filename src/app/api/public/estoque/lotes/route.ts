import { NextResponse } from 'next/server';
import { apiKeyAuthService } from '@/lib/services/api-key-auth-service';
import { estoqueLotesPublicosService } from '@/lib/services/estoque-lotes-publicos-service';

const ERRO_API_KEY =
  'Não autorizado. Forneça uma API key válida no header Authorization ou X-API-Key';

function produtoInformado(produto: unknown): produto is string {
  return typeof produto === 'string' && produto.trim().length > 0;
}

export async function POST(request: Request) {
  try {
    if (!apiKeyAuthService.validateRequest(request)) {
      return NextResponse.json({ error: ERRO_API_KEY }, { status: 401 });
    }

    const payload = (await request.json()) as { produto?: unknown };
    if (!produtoInformado(payload?.produto)) {
      return NextResponse.json(
        { error: 'Produto é obrigatório' },
        { status: 400 },
      );
    }

    const resultado = await estoqueLotesPublicosService.consultar(payload.produto);
    return NextResponse.json({ success: true, ...resultado }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido';
    console.error('[API Public Estoque Lotes] Erro ao consultar:', error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
