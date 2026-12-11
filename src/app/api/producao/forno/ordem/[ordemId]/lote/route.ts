import { NextResponse } from 'next/server';

import { fornoLoteRepository } from '@/data/producao-etapa/FornoLoteRepository';
import { ordemProducaoRepository } from '@/data/producao/OrdemProducaoRepository';
import {
  parseProducaoTurnoNumero,
  TURNO_INFORME_MESSAGE,
  TurnoNaoCadastradoError,
} from '@/domain/producao-turno/producao-turno-numero';
import type { ProducaoTurnoNumero } from '@/domain/producao-turno/producao-turno-types';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { sessionUsuarioIdResolver } from '@/lib/auth/session-usuario-id-resolver';
import { PainelEtapaRevalidator } from '@/lib/painel/revalidate-painel-etapa';
import { etapaReabrirService } from '@/lib/services/etapa-reabrir-service';
import { notifyEtapaProductionAfterLoteSave } from '@/lib/services/etapa-production-notification';
import {
  fornoLoteService,
  type FornoLoteOperacaoResultado,
} from '@/lib/services/forno-lote-service';
import {
  decidirGravacaoForno,
  type RespostaGravacaoForno,
} from '@/lib/services/ordem-anterior-gravacao-forno';
import { ordemAnteriorLancamentoConsulta } from '@/lib/services/ordem-anterior-lancamento-consulta';
import { SupabaseProductService } from '@/lib/services/products/supabase-product-service';

type CorpoLoteForno = {
  turno?: unknown;
  assadeiras?: unknown;
  unidades?: unknown;
  fotoUrl?: string;
  fotoId?: string;
  fotoUploadedAt?: string;
  continuaProduzindo?: boolean;
  destinoConfirmado?: boolean;
  somenteVerificar?: boolean;
};

type PedidoLoteForno = {
  ordemId: string;
  ordem: OrdemProducaoRecord;
  turno: ProducaoTurnoNumero;
  assadeiras: number;
  unidades: number;
  fotoUrl?: string;
  fotoId?: string;
  fotoUploadedAt?: string;
  continuaProduzindo: boolean;
  destinoConfirmado: boolean;
  somenteVerificar: boolean;
};

type LoteFornoCriado = {
  ordem: OrdemProducaoRecord;
  lote: FornoLoteOperacaoResultado['lote'];
  insumoConsumo: FornoLoteOperacaoResultado['insumoConsumo'];
};

type RespostaForno = RespostaGravacaoForno<FornoLoteOperacaoResultado>;

export async function POST(
  request: Request,
  context: { params: Promise<{ ordemId: string }> },
) {
  try {
    const pedido = await lerPedidoLoteForno(request, context);
    if (pedido instanceof NextResponse) return pedido;
    const criado = await decidirECriarLoteForno(pedido);
    if (criado instanceof NextResponse) return criado;
    return await responderLoteFornoCriado(criado);
  } catch (error) {
    return responderErroLoteForno(error);
  }
}

async function lerPedidoLoteForno(
  request: Request,
  context: { params: Promise<{ ordemId: string }> },
): Promise<PedidoLoteForno | NextResponse> {
  const { ordemId } = await context.params;
  if (!ordemId?.trim()) {
    return NextResponse.json({ error: 'ID da ordem inválido' }, { status: 400 });
  }

  const body = (await request.json()) as CorpoLoteForno;
  const turno = parseProducaoTurnoNumero(body.turno);
  if (turno == null) {
    return NextResponse.json({ error: TURNO_INFORME_MESSAGE }, { status: 400 });
  }

  const quantidades = quantidadesDoCorpo(body);
  if (quantidades instanceof NextResponse) return quantidades;

  const ordem = await ordemProducaoRepository.findById(ordemId);
  if (!ordem) {
    return NextResponse.json({ error: 'Ordem de produção não encontrada' }, { status: 404 });
  }

  return pedidoLoteForno(ordemId, ordem, turno, body, quantidades);
}

function quantidadesDoCorpo(body: CorpoLoteForno): NextResponse | { assadeiras: number; unidades: number } {
  const assadeiras = Number(body.assadeiras) || 0;
  const unidades = Number(body.unidades) || 0;
  if (assadeiras < 0 || unidades < 0) {
    return NextResponse.json({ error: 'Valores não podem ser negativos' }, { status: 400 });
  }
  return { assadeiras, unidades };
}

function pedidoLoteForno(
  ordemId: string,
  ordem: OrdemProducaoRecord,
  turno: ProducaoTurnoNumero,
  body: CorpoLoteForno,
  quantidades: { assadeiras: number; unidades: number },
): PedidoLoteForno {
  return {
    ordemId,
    ordem,
    turno,
    assadeiras: quantidades.assadeiras,
    unidades: quantidades.unidades,
    fotoUrl: body.fotoUrl || undefined,
    fotoId: body.fotoId || undefined,
    fotoUploadedAt: body.fotoUploadedAt || undefined,
    continuaProduzindo: body.continuaProduzindo ?? true,
    destinoConfirmado: body.destinoConfirmado === true,
    somenteVerificar: body.somenteVerificar === true,
  };
}

async function decidirECriarLoteForno(
  pedido: PedidoLoteForno,
): Promise<LoteFornoCriado | NextResponse> {
  const decisao = await decidirGravacaoForno({
    ordem: pedido.ordem,
    agora: new Date(),
    destinoConfirmado: pedido.destinoConfirmado,
    somenteVerificar: pedido.somenteVerificar,
    consulta: ordemAnteriorLancamentoConsulta,
    reabrir: (ordemId, etapa) => etapaReabrirService.reabrir(ordemId, etapa),
    criar: () => criarLoteForno(pedido),
  });
  if (semLoteCriado(decisao)) {
    return NextResponse.json(decisao.body, { status: decisao.status });
  }
  return {
    ordem: pedido.ordem,
    lote: decisao.body.lote,
    insumoConsumo: decisao.body.insumoConsumo,
  };
}

function semLoteCriado(
  decisao: RespostaForno,
): decisao is Exclude<RespostaForno, { status: 200; body: FornoLoteOperacaoResultado }> {
  return decisao.status !== 200 || 'seguir' in decisao.body || 'code' in decisao.body;
}

async function criarLoteForno(pedido: PedidoLoteForno): Promise<FornoLoteOperacaoResultado> {
  return fornoLoteService.criarLotePorOrdem({
    ordemProducaoId: pedido.ordemId,
    quantidade: { assadeiras: pedido.assadeiras, unidades: pedido.unidades },
    fotos: {
      fotoUrl: pedido.fotoUrl || undefined,
      fotoId: pedido.fotoId || undefined,
      fotoUploadedAt: pedido.fotoUploadedAt || undefined,
    },
    continuaProduzindo: pedido.continuaProduzindo,
    turno: pedido.turno,
    criadoPor: await sessionUsuarioIdResolver.resolve(),
  });
}

async function responderLoteFornoCriado(criado: LoteFornoCriado) {
  await avisarForno(criado.ordem);
  PainelEtapaRevalidator.run('forno');
  return NextResponse.json({
    message: 'Lote criado com sucesso',
    loteId: criado.lote.id,
    insumoConsumo: criado.insumoConsumo,
  });
}

async function avisarForno(ordem: OrdemProducaoRecord) {
  try {
    const [produto, lotesByOrdem] = await Promise.all([
      new SupabaseProductService().findById(ordem.produtoId),
      fornoLoteRepository.listByOrdemProducaoIds([ordem.id]),
    ]);
    await notifyEtapaProductionAfterLoteSave({
      stage: 'forno',
      ordem,
      produtoNome: produto?.nome || 'Produto não informado',
      lotes: lotesByOrdem.get(ordem.id) ?? [],
    });
  } catch {
    // notificação opcional
  }
}

function responderErroLoteForno(error: unknown) {
  if (error instanceof TurnoNaoCadastradoError) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  const message = error instanceof Error ? error.message : 'Erro desconhecido';
  return NextResponse.json({ error: message }, { status: 500 });
}
