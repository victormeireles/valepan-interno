# Estoque por lote — tela

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mostrar os lotes na lista de estoque, contar por data no ajuste, exigir data de fabricação na saída e marcar o lote no histórico.

**Architecture:** A lista continua com o total. Ao expandir, uma action lê `estoqueLoteService.listarLotes`. O ajuste manda as linhas para `registrarContagem`. A saída manda `dataFabricacao` para `registrarSaida`. O histórico usa `rotuloLoteEstoque`. Depende de `2026-12-02-estoque-por-lote-integracao.md`.

**Tech Stack:** Next.js 15, React client components, Vitest, Tailwind, Material Icons.

**Spec:** `docs/superpowers/specs/2026-12-02-estoque-por-lote-design.md`

## Global Constraints

- Copy pt-BR. Rótulo `Lote 159 · 08/06/2026`. Sem lote aparece como `Sem lote`.
- Ajuste: data obrigatória em cada linha, número só leitura, dá para adicionar e remover linha. Data repetida, vazia ou inválida não salva. Salvar sem linhas zera o produto. Sem lote é só leitura e avisa que zera ao salvar.
- Saída: data de fabricação obrigatória, distinta do campo `data` que já é a data da saída. Número calculado, só leitura.
- Histórico sem data fica como hoje, sem rótulo.
- Painel de TV não muda. Alvo de toque do expandir e dos botões de linha pelo menos 44px. `aria-label` em botão de ícone.
- Permissão segue `interno_estoque`.

## File structure

- `src/features/stock-dashboard/stock-quantity-columns.ts` — inclui unidade escondida quando Sem lote tem quantidade
- `src/app/actions/stock-actions.ts` — listar lotes, contagem, data na saída
- `src/features/stock-dashboard/components/StockLoteBreakdown.tsx` — linhas expandidas
- `src/features/stock-dashboard/components/StockFamilyCard.tsx` — expandir o produto
- `src/features/stock-dashboard/components/StockAdjustmentDialog.tsx` — contagem
- `src/features/stock-dashboard/components/StockCountLines.tsx` — linhas do formulário
- `src/features/stock-dashboard/components/StockOutflowDialog.tsx` — data de fabricação
- `src/features/stock-dashboard/components/StockDashboard.tsx` — liga contagem e saída
- `src/features/stock-dashboard/components/StockMovementTimeline.tsx` — rótulo do lote

---

### Task 1: Lista expandida

**Files:**
- Create: `src/features/stock-dashboard/stock-quantity-columns.ts`
- Test: `src/features/stock-dashboard/stock-quantity-columns.test.ts`
- Create: `src/features/stock-dashboard/components/StockLoteBreakdown.tsx`
- Modify: `src/app/actions/stock-actions.ts`
- Modify: `src/features/stock-dashboard/components/StockFamilyCard.tsx`
- Modify: `src/features/stock-dashboard/components/ProductStockRow.tsx`

**Interfaces:**
- Consumes: `estoqueLoteService.listarLotes`, `rotuloLoteEstoque`, `StockQuantityColumns` de `ProductStockRow.tsx`
- Produces: `listStockLotesAction({ tipoEstoqueId: string; produtoId: string })` com o retorno de `listarLotes`
- Produces: `colunasComSaldoExtra(columns: StockQuantityColumns, extras: Quantidade[]): StockQuantityColumns`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { colunasComSaldoExtra } from './stock-quantity-columns';

const zero = { caixas: 0, pacotes: 0, unidades: 0, kg: 0 };

describe('colunasComSaldoExtra', () => {
  it('abre unidade e kg quando Sem lote tem quantidade nessas colunas', () => {
    expect(colunasComSaldoExtra(
      { cx: true, pct: true, un: false, kg: false },
      [{ ...zero, unidades: -1, kg: 0.5 }],
    )).toEqual({ cx: true, pct: true, un: true, kg: true });
  });

  it('não esconde coluna que já estava visível', () => {
    expect(colunasComSaldoExtra(
      { cx: true, pct: true, un: true, kg: false },
      [zero],
    )).toEqual({ cx: true, pct: true, un: true, kg: false });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/features/stock-dashboard/stock-quantity-columns.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

`colunasComSaldoExtra` liga `un` se alguma quantidade tem `unidades !== 0`, e `kg` se algum `kg !== 0`. `cx` e `pct` permanecem como receberam.

`listStockLotesAction` exige `interno_estoque` em `ler`, valida os dois ids como uuid string não vazia e devolve `estoqueLoteService.listarLotes`.

`ProductStockRow` ganha `expanded: boolean` e `onToggleExpand: () => void`. O botão, antes do menu, usa o ícone Material `expand_more` ou `expand_less`, `aria-expanded`, `aria-label` `Ver lotes de ${produto}` / `Ocultar lotes de ${produto}`, e `min-h-11 min-w-11`.

`StockLoteBreakdown` recebe `lotes`, `semLote`, `columns` e `gridStyle`. Cada lote com alguma quantidade diferente de zero vira uma linha com `rotuloLoteEstoque`. Sem lote entra no fim quando alguma das quatro quantidades é diferente de zero, com o texto `Sem lote`. Quantidade negativa aparece com o sinal. Enquanto carrega, uma linha `Carregando lotes`. Em erro, `Não foi possível carregar os lotes`.

`StockFamilyCard` guarda o produto expandido e o resultado da action. Ao expandir, chama `listStockLotesAction`. As colunas do card passam por `colunasComSaldoExtra` com o `semLote` carregado. O breakdown fica dentro do `li`, abaixo de `ProductStockRow`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/features/stock-dashboard/stock-quantity-columns.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/stock-dashboard/stock-quantity-columns.ts src/features/stock-dashboard/stock-quantity-columns.test.ts src/features/stock-dashboard/components/StockLoteBreakdown.tsx src/features/stock-dashboard/components/StockFamilyCard.tsx src/features/stock-dashboard/components/ProductStockRow.tsx src/app/actions/stock-actions.ts
git commit -m "feat(estoque): mostra os lotes ao expandir o produto"
```

---

### Task 2: Contagem no ajuste

**Files:**
- Create: `src/features/stock-dashboard/components/StockCountLines.tsx`
- Modify: `src/features/stock-dashboard/components/StockAdjustmentDialog.tsx`
- Modify: `src/features/stock-dashboard/components/StockDashboard.tsx`
- Modify: `src/app/actions/stock-actions.ts`

**Interfaces:**
- Consumes: `erroLinhasContagem`, `loteFromDataFabricacaoEtiqueta`, `listStockLotesAction`, `estoqueLoteService.registrarContagem`
- Produces: `adjustStockAction({ estoqueNome, produto, linhas })` onde cada linha é `{ dataFabricacao: string, quantidade: Quantidade }`

- [ ] **Step 1: Trocar o contrato da action**

`adjustStockSchema` deixa de receber `quantidade` única. Passa a receber `linhas`, array de `{ dataFabricacao, quantidade }`. Quantidades com mínimo 0, como o schema atual. Antes de gravar, `erroLinhasContagem`; se vier mensagem, lançar `Error` com ela. Chamar `registrarContagem`. O retorno continua `{ success: true, record }` com o total novo. Lista vazia é payload válido.

- [ ] **Step 2: Formulário**

`StockAdjustmentDialog` abre chamando `listStockLotesAction` com os ids do produto. As linhas iniciais são os lotes já existentes. Sem lote, quando alguma quantidade é diferente de zero, aparece só para leitura: `Sem lote` mais as quantidades e o texto `Ao salvar, essa quantidade zera.`

`StockCountLines` edita a lista: input `type="date"` com `aria-label` `Data de fabricação`, número só leitura vindo de `loteFromDataFabricacaoEtiqueta` (vazio se a data não gerar número), quatro quantidades, botão `Remover lote` e botão `Adicionar lote` que inclui uma linha com data vazia e quantidades zeradas. Alvos de 44px.

Salvar fica desabilitado enquanto `erroLinhasContagem` devolve mensagem. A mensagem aparece acima dos botões. Lista sem linhas pode salvar. `StockDashboard.handleConfirmAdjust` envia `linhas` e atualiza o total do produto com `response.record`.

- [ ] **Step 3: Run the domain test that guarda as mensagens**

Run: `npx vitest run src/domain/estoque/estoque-saldo-lote-calculo.test.ts`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add src/features/stock-dashboard/components/StockCountLines.tsx src/features/stock-dashboard/components/StockAdjustmentDialog.tsx src/features/stock-dashboard/components/StockDashboard.tsx src/app/actions/stock-actions.ts
git commit -m "feat(estoque): ajusta o saldo como contagem por lote"
```

---

### Task 3: Data de fabricação na saída

**Files:**
- Modify: `src/features/stock-dashboard/components/StockOutflowDialog.tsx`
- Modify: `src/features/stock-dashboard/components/StockDashboard.tsx`
- Modify: `src/app/actions/stock-actions.ts`

**Interfaces:**
- Consumes: `loteFromDataFabricacaoEtiqueta`, `registrarSaida` com `dataFabricacao`
- O campo novo não reutiliza `data`, que continua sendo a data da saída.

- [ ] **Step 1: Action**

Em `registerOutflowSchema`, acrescentar `dataFabricacao: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)`. `registerOutflowAction` passa esse valor para `registrarSaida`. Data que não gera número lança `Error('Data de fabricação inválida.')` antes da saída.

- [ ] **Step 2: Formulário**

No `StockOutflowDialog`, abaixo da data da saída, input `type="date"` com label `Data de fabricação`, obrigatório. Ao lado, texto só leitura `Lote` com o número calculado, ou vazio se a data for inválida. O submit que já existe inclui `dataFabricacao` no payload. Sem data, o botão salvar fica desabilitado.

`handleOutflowSubmit` repassa `dataFabricacao`.

- [ ] **Step 3: Commit**

```bash
git add src/features/stock-dashboard/components/StockOutflowDialog.tsx src/features/stock-dashboard/components/StockDashboard.tsx src/app/actions/stock-actions.ts
git commit -m "feat(estoque): exige a data de fabricação na saída da tela"
```

---

### Task 4: Rótulo no histórico

**Files:**
- Modify: `src/features/stock-dashboard/components/StockMovementTimeline.tsx`

**Interfaces:**
- Consumes: `EstoqueMovimentoRecord.dataFabricacao` e `numeroLote`, `rotuloLoteEstoque`

- [ ] **Step 1: Mostrar o lote**

Dentro de cada `li`, depois da linha de origem, se `dataFabricacao` e `numeroLote` existem:

```tsx
<p className="mt-1 text-xs font-medium text-stone-600">
  {rotuloLoteEstoque(mov.numeroLote, mov.dataFabricacao)}
</p>
```

Sem data, não renderizar esse parágrafo.

- [ ] **Step 2: Run the rótulo test**

Run: `npx vitest run src/domain/estoque/rotulo-lote-estoque.test.ts`
Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add src/features/stock-dashboard/components/StockMovementTimeline.tsx
git commit -m "feat(estoque): marca o lote no histórico"
```
