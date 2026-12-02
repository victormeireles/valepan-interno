# Estoque por lote — embalagem, saída e API

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer a embalagem, a saída e a API gravarem a data de fabricação no movimento de estoque.

**Architecture:** Os chamadores passam a data já resolvida para `estoqueLoteService.aplicarDelta`. A API usa `resolverLoteChave` e responde 400 quando a chave recusa. Depende de `2026-12-02-estoque-por-lote-servico.md`.

**Tech Stack:** Next.js 15, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-estoque-por-lote-design.md`

**Ordem:** depois de `2026-12-02-estoque-por-lote-servico.md`, antes de `2026-12-02-estoque-por-lote-tela.md`.

## Global Constraints

- Entrada de embalagem usa `dataFabricacao` do lote, copiada de `pedido.dataFabricacaoEtiqueta`. Sem data, o movimento fica sem lote.
- Exclusão de lote de embalagem continua origem `saida` e leva a mesma data.
- API: `dataFabricacao` e `numeroLote` opcionais. Nenhum dos dois grava vazio. Divergência responde 400 e não grava.
- Só número usa o ano da data da saída; se o número for maior que o dia do ano da saída, o ano é o anterior.
- `createStockAction`, `PATCH /api/estoque/item` e `POST /api/producao/saidas/[rowId]/partial` continuam sem lote.
- `docs/API_SAIDAS.md` exige `git add -f`.

---

### Task 1: Embalagem, saída e API

**Files:**
- Modify: `src/app/api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote/route.ts` no `aplicarDelta` depois de criar o lote
- Modify: `src/lib/services/embalagem-lote-service.ts` no delta de atualização e em `excluirLote`
- Modify: `src/lib/services/embalagem-lote-service.test.ts`
- Modify: `src/lib/services/saida-movimento-service.ts` `registrarSaida`, `estornarSaida`, `ajustarRealizado`
- Modify: `src/lib/services/saida-movimento-service.test.ts`
- Modify: `src/app/api/public/saidas/route.ts`
- Modify: `src/app/api/public/saidas/estoque-integration.test.ts`
- Modify: `docs/API_SAIDAS.md`

**Interfaces:**
- Consumes: `estoqueLoteService.aplicarDelta`, `resolverLoteChave`
- `registrarSaida` ganha `dataFabricacao?: string | null`. Número não entra: o serviço calcula.

- [ ] **Step 1: Write the failing tests**

No teste da API, acrescentar:

```ts
it('recusa data e número que não batem', async () => {
  const { POST } = await import('./route');
  const res = await POST(new Request('http://localhost/api/public/saidas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': 'test' },
    body: JSON.stringify({
      data: '2026-06-08',
      cliente: 'Cliente A',
      produto: 'Pao Brioche',
      meta: { caixas: 1, pacotes: 0, unidades: 0, kg: 0 },
      dataFabricacao: '2026-06-08',
      numeroLote: 160,
    }),
  }));
  expect(res.status).toBe(400);
  expect(registrarSaidaMock).not.toHaveBeenCalled();
});

it('envia a data calculada quando só o número vem', async () => {
  const { POST } = await import('./route');
  const res = await POST(new Request('http://localhost/api/public/saidas', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-Key': 'test' },
    body: JSON.stringify({
      data: '2027-01-10',
      cliente: 'Cliente A',
      produto: 'Pao Brioche',
      meta: { caixas: 1, pacotes: 0, unidades: 0, kg: 0 },
      numeroLote: 360,
    }),
  }));
  expect(res.status).toBe(201);
  expect(registrarSaidaMock).toHaveBeenCalledWith(
    expect.objectContaining({ dataFabricacao: '2026-12-26' }),
  );
});
```

O teste que já espera `registrarSaida` sem lote continua válido: ausência dos campos chama com `dataFabricacao: null`.

Em `saida-movimento-service.test.ts`, trocar o mock de `estoqueService.aplicarDelta` por `estoqueLoteService.aplicarDelta`. No fixture, `dataFabricacao: null` e `numeroLote: null`. Acrescentar:

```ts
it('estorno devolve no lote gravado no movimento', async () => {
  mockFindMovimentoById.mockResolvedValue(buildSaidaMovimento({
    dataFabricacao: '2026-06-08',
    numeroLote: 159,
  }));
  await saidaMovimentoService.estornarSaida('mov-1');
  expect(mockAplicarDelta).toHaveBeenCalledWith(expect.objectContaining({
    dataFabricacao: '2026-06-08',
    delta: { caixas: 5, pacotes: 0, unidades: 0, kg: 0 },
    allowNegative: true,
    origem: 'saida',
  }));
});
```

Em `embalagem-lote-service.test.ts`, o delta de atualização com `dataFabricacao: '2026-06-08'` no lote chama `estoqueLoteService.aplicarDelta` com essa data. `excluirLote` chama `registrarSaida` com a mesma data.

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/app/api/public/saidas/estoque-integration.test.ts src/lib/services/saida-movimento-service.test.ts src/lib/services/embalagem-lote-service.test.ts`
Expected: FAIL nos casos novos. O caso antigo da API sem lote ainda passa só depois do Step 3, se a assinatura nova for obrigatória no mock.

- [ ] **Step 3: Write minimal implementation**

Rota pública, antes de `registrarSaida`:

```ts
const lote = resolverLoteChave({
  dataFabricacao: payload.dataFabricacao,
  numeroLote: payload.numeroLote,
  dataReferencia: payload.data,
});
if (lote.status === 'recusado') {
  return NextResponse.json({ error: lote.motivo }, { status: 400 });
}
```

Passar `dataFabricacao: lote.status === 'valido' ? lote.lote.dataFabricacao : null`.

`registrarSaida` troca `estoqueService.aplicarDelta` por `estoqueLoteService.aplicarDelta`, com `allowNegative: true`, `origem: 'saida'`, `clienteDestino` e `dataFabricacao`. Delta continua negativo, vindo de `deltaFromQuantidade`.

`estornarSaida` e `ajustarRealizado` passam `dataFabricacao: movimento.dataFabricacao` no mesmo `aplicarDelta`. Estorno soma a quantidade absoluta. Ajuste mantém o sinal que já tem.

Rota de criação do lote de embalagem passa `dataFabricacao: loteRecord.dataFabricacao` para `estoqueLoteService.aplicarDelta`, com `origem: 'embalagem'` e `embalagemLoteId`. Atualização em `EmbalagemLoteService` faz o mesmo com `existing.dataFabricacao`. String vazia vira `null`. `excluirLote` chama `registrarSaida` com `dataFabricacao: lote.dataFabricacao || null`. Origem da exclusão permanece `saida`.

`docs/API_SAIDAS.md`: na tabela de opcionais, `dataFabricacao` (`YYYY-MM-DD`) e `numeroLote` (inteiro). Descrever as quatro combinações do spec, inclusive a recusa 400 quando não batem e a gravação vazia quando nenhum vem.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/app/api/public/saidas/estoque-integration.test.ts src/lib/services/saida-movimento-service.test.ts src/lib/services/embalagem-lote-service.test.ts src/domain/estoque/estoque-lote-chave.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/app/api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote/route.ts src/lib/services/embalagem-lote-service.ts src/lib/services/embalagem-lote-service.test.ts src/lib/services/saida-movimento-service.ts src/lib/services/saida-movimento-service.test.ts src/app/api/public/saidas/route.ts src/app/api/public/saidas/estoque-integration.test.ts docs/API_SAIDAS.md
git commit -m "feat(estoque): grava o lote na embalagem, na saída e na API"
```

`docs/API_SAIDAS.md` está coberto por `*.md` no gitignore. Usar `git add -f` nesse arquivo.
