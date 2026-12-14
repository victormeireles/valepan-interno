import { describe, expect, it, vi } from 'vitest';
import { resolveEtapaContinuidade } from '@/domain/producao-etapa/etapa-continuidade-policy';
import { MENSAGEM_LANCAR, MENSAGEM_VERIFICAR } from '@/domain/producao-etapa/ordem-anterior-escolha-fluxo';
import type { OrdemAnteriorCartao } from '@/domain/producao-etapa/ordem-anterior-lancamento';
import {
  OrdemAnteriorLoteNovoCoordenador,
  pedidoDestinoConfirmado,
  pedidoSomenteVerificar,
} from './ordem-anterior-lote-novo-coordenador';

const quantidades = { caixas: 2, pacotes: 1, unidades: 4, kg: 3 };
const cartao: OrdemAnteriorCartao = {
  ordemProducaoId: 'antiga',
  dataProducao: '2026-12-10',
  produto: 'HB Brioche 60g',
  produzido: 20,
  meta: 34,
  unidade: 'lt',
  faixa: 'ja-boleado',
  vaiReabrir: false,
  marcada: true,
};

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('OrdemAnteriorLoteNovoCoordenador', () => {
  const coordenador = new OrdemAnteriorLoteNovoCoordenador();

  it('monta o rótulo do forno pela unidade e o da embalagem sem unidade de forno', () => {
    expect(coordenador.rotulo('forno', 'assadeiras', quantidades)).toBe('2 lt');
    expect(coordenador.rotulo('forno', 'unidades', quantidades)).toBe('4 un');
    expect(coordenador.rotulo('embalagem', 'assadeiras', quantidades)).toBe('2 cx · 1 pct · 4 un · 3 kg');
  });

  it('lê a quantidade nova na unidade do cartão', () => {
    expect(coordenador.quantidadeNova('lt', quantidades)).toBe(2);
    expect(coordenador.quantidadeNova('cx', quantidades)).toBe(2);
    expect(coordenador.quantidadeNova('un', quantidades)).toBe(4);
    expect(coordenador.quantidadeNova('pct', quantidades)).toBe(1);
    expect(coordenador.quantidadeNova('kg', quantidades)).toBe(3);
  });

  it('manda só uma flag e usa o id do cartão na url', async () => {
    const chamadas: { url: string; body: Record<string, unknown> }[] = [];
    const buscar = vi.fn(async (url: string, init: RequestInit) => {
      chamadas.push({ url, body: JSON.parse(String(init.body)) as Record<string, unknown> });
      return json(200, { seguir: true });
    });
    const cliente = new OrdemAnteriorLoteNovoCoordenador(buscar);
    const base = { assadeiras: 2, unidades: 0, continuaProduzindo: true, turno: 1 };

    await cliente.postar({
      mode: 'forno',
      ordemAbertaId: 'aberta',
      pedido: pedidoSomenteVerificar(),
      corpo: { ...base, destinoConfirmado: true },
    });
    await cliente.postar({
      mode: 'embalagem',
      ordemAbertaId: 'aberta',
      pedido: pedidoDestinoConfirmado('antiga'),
      corpo: { ...base, somenteVerificar: true },
    });

    expect(chamadas[0]?.url).toBe('/api/producao/forno/ordem/aberta/lote');
    expect(chamadas[0]?.body).toMatchObject({ somenteVerificar: true });
    expect(chamadas[0]?.body).not.toHaveProperty('destinoConfirmado');
    expect(chamadas[1]?.url).toBe('/api/producao/embalagem/pedido/antiga/lote');
    expect(chamadas[1]?.body).toMatchObject({ destinoConfirmado: true });
    expect(chamadas[1]?.body).not.toHaveProperty('somenteVerificar');
  });

  it('chama o fetch com a janela como this', async () => {
    const buscar = function (this: unknown) {
      expect(this).toBe(globalThis);
      return json(200, { loteId: 'l1' });
    };
    const cliente = new OrdemAnteriorLoteNovoCoordenador(buscar);

    await expect(
      cliente.postar({
        mode: 'forno',
        ordemAbertaId: 'aberta',
        pedido: pedidoDestinoConfirmado('aberta'),
        corpo: { turno: 1 },
      }),
    ).resolves.toMatchObject({ http: { tipo: 'gravado' } });
  });

  it('rede caída e corpo que não é json viram falha da fase', async () => {
    const rede = new OrdemAnteriorLoteNovoCoordenador(async () => {
      throw new Error('offline');
    });
    const semJson = new OrdemAnteriorLoteNovoCoordenador(async () => new Response('nao', { status: 500 }));
    const pedido = pedidoSomenteVerificar();
    const entrada = { mode: 'forno' as const, ordemAbertaId: 'aberta', pedido, corpo: {} };

    await expect(rede.postar(entrada)).resolves.toMatchObject({
      http: { tipo: 'falha', mensagem: MENSAGEM_VERIFICAR },
    });
    await expect(semJson.postar({ ...entrada, pedido: pedidoDestinoConfirmado('antiga') })).resolves.toMatchObject({
      http: { tipo: 'falha', mensagem: MENSAGEM_LANCAR },
    });
  });

  it('409 pergunta, seguir não grava e 200 com lote fica gravado', async () => {
    const buscar = vi
      .fn()
      .mockResolvedValueOnce(json(409, { code: 'ordem-anterior', cartoes: [cartao] }))
      .mockResolvedValueOnce(json(200, { seguir: true }))
      .mockResolvedValueOnce(json(200, { loteId: 'l1', insumoConsumo: { avisos: ['fim'] } }));
    const cliente = new OrdemAnteriorLoteNovoCoordenador(buscar);
    const base = { mode: 'forno' as const, ordemAbertaId: 'aberta', corpo: { turno: 1 } };

    const pergunta = await cliente.postar({ ...base, pedido: pedidoSomenteVerificar() });
    const seguir = await cliente.postar({ ...base, pedido: pedidoSomenteVerificar() });
    const gravado = await cliente.postar({ ...base, pedido: pedidoDestinoConfirmado('antiga') });

    expect(pergunta.http).toEqual({ tipo: 'perguntar', cartoes: [cartao] });
    expect(cliente.idMarcado(cartaoLista(pergunta))).toBe('antiga');
    expect(seguir.http).toEqual({ tipo: 'seguir' });
    expect(gravado.http).toEqual({ tipo: 'gravado' });
    expect(gravado.cru).toMatchObject({ loteId: 'l1' });
  });

  it('depois da marca abre a continuidade do cartão ou grava na hora', () => {
    const abaixo = coordenador.aposMarca({ cartao, quantidadeNova: 1, intent: 'salvar-finalizar' });
    const cheio = coordenador.aposMarca({
      cartao: { ...cartao, produzido: 30 },
      quantidadeNova: 1,
      intent: 'salvar',
    });

    expect(abaixo.tipo).toBe('dialogo');
    if (abaixo.tipo === 'dialogo') {
      expect(abaixo.dialogo.continuaProduzindo).toBe(false);
      expect(abaixo.dialogo.resumo).toMatchObject({ lancado: 21, ordem: 34, unidade: 'lt' });
      expect(abaixo.dialogo.ordemDestinoId).toBe('antiga');
    }
    expect(cheio).toEqual({ tipo: 'gravar', continuaProduzindo: true });
    expect(
      coordenador.precisaVerificar('salvar', resolveEtapaContinuidade({ totalProjetado: 10, metaReferencia: 34, unidade: 'lt' })),
    ).toBe(false);
  });
});

function cartaoLista(leitura: { http: { tipo: string; cartoes?: OrdemAnteriorCartao[] } }): OrdemAnteriorCartao[] {
  return leitura.http.tipo === 'perguntar' ? (leitura.http.cartoes ?? []) : [];
}
