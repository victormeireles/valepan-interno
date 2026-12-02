# Estoque por lote — serviço

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aplicar delta e contagem por lote chamando `aplicar_movimentos_estoque_lote`.

**Architecture:** `EstoqueLoteService` resolve tipo e produto, calcula o delta que cabe no total e envia os movimentos. `EstoqueSaldoLoteRepository` lista as linhas e faz o RPC. Depende de `2026-12-02-estoque-por-lote-gravacao.md` e de `planejarContagem`.

**Tech Stack:** TypeScript, Vitest, Supabase.

**Spec:** `docs/superpowers/specs/2026-12-02-estoque-por-lote-design.md`

**Ordem:** depois da tabela, antes de `2026-12-02-estoque-por-lote-integracao.md`.

## Global Constraints

- Delta enviado à função é o que de fato alterou o total (`calcularDelta` depois de `somarQuantidades`).
- Delta aplicado todo zerado não chama a função.
- Contagem sem mudança não chama a função. Plano usa origem `ajuste_manual`.
- Data inválida lança `Data de fabricação inválida.`

---

### Task 1: Serviço

**Files:**
- Create: `src/data/estoque/EstoqueSaldoLoteRepository.ts`
- Create: `src/lib/services/estoque-lote-service.ts`
- Test: `src/lib/services/estoque-lote-service.test.ts`

**Interfaces:**
- Consumes: `planejarContagem`, `calcularSemLote`, `loteFromDataFabricacaoEtiqueta`, `estoqueResolverService`, `estoqueRepository.findSaldo`, `somarQuantidades`, `calcularDelta`
- Produces:

```ts
export type DeltaComLoteInput = {
  cliente: string;
  produto: string;
  delta: Quantidade;
  origem: EstoqueMovimentoOrigem;
  allowNegative?: boolean;
  dataFabricacao?: string | null;
  embalagemLoteId?: string | null;
  clienteDestino?: string | null;
  criadoPor?: string | null;
};

export class EstoqueLoteService {
  aplicarDelta(input: DeltaComLoteInput): Promise<EstoqueRecord & { movimentoId: string }>
  registrarContagem(input: {
    cliente: string;
    produto: string;
    linhas: { dataFabricacao: string; quantidade: Quantidade }[];
    criadoPor?: string | null;
  }): Promise<EstoqueRecord>
  listarLotes(tipoEstoqueId: string, produtoId: string): Promise<{
    lotes: { dataFabricacao: string; numeroLote: number; quantidade: Quantidade }[];
    semLote: Quantidade;
    total: Quantidade;
  }>
}
export const estoqueLoteService: EstoqueLoteService
```

- [ ] **Step 1: Write the failing test**

Mockar o repositório de lote e `estoqueRepository.findSaldo` / `estoqueResolverService`. Não chamar Supabase.

```ts
import { describe, expect, it, vi } from 'vitest';
import { EstoqueLoteService } from './estoque-lote-service';

const q = (caixas: number) => ({ caixas, pacotes: 0, unidades: 0, kg: 0 });

function service(parcial: {
  saldo?: ReturnType<typeof q>;
  lotes?: { dataFabricacao: string; numeroLote: number; quantidade: ReturnType<typeof q> }[];
}) {
  const aplicar = vi.fn(async () => ({ saldo: q(0), movimentoIds: ['m1'] }));
  const listar = vi.fn(async () => parcial.lotes ?? []);
  const svc = new EstoqueLoteService({
    aplicar,
    listar,
    resolverTipo: async () => 'tipo-1',
    resolverProduto: async () => 'prod-1',
    saldoAtual: async () => parcial.saldo ?? q(0),
  });
  return { svc, aplicar };
}

describe('EstoqueLoteService', () => {
  it('saída com data grava o número calculado e não mexe em outro lote', async () => {
    const { svc, aplicar } = service({ saldo: q(10) });
    await svc.aplicarDelta({
      cliente: 'Padaria',
      produto: 'Brioche',
      delta: q(-2),
      origem: 'saida',
      allowNegative: true,
      dataFabricacao: '2026-06-08',
    });
    expect(aplicar).toHaveBeenCalledWith(expect.objectContaining({
      tipoEstoqueId: 'tipo-1',
      produtoId: 'prod-1',
      movimentos: [
        expect.objectContaining({
          delta: q(-2),
          dataFabricacao: '2026-06-08',
          numeroLote: 159,
          origem: 'saida',
        }),
      ],
    }));
  });

  it('saída sem data envia o movimento sem lote', async () => {
    const { svc, aplicar } = service({ saldo: q(4) });
    await svc.aplicarDelta({
      cliente: 'Padaria',
      produto: 'Brioche',
      delta: q(-4),
      origem: 'saida',
      allowNegative: true,
    });
    expect(aplicar.mock.calls[0][0].movimentos[0]).toMatchObject({
      dataFabricacao: null,
      numeroLote: null,
      delta: q(-4),
    });
  });

  it('envia o delta que de fato cabe no total quando não pode negativar', async () => {
    const { svc, aplicar } = service({ saldo: q(2) });
    await svc.aplicarDelta({
      cliente: 'Padaria',
      produto: 'Brioche',
      delta: q(-5),
      origem: 'embalagem',
      allowNegative: false,
      dataFabricacao: '2026-06-08',
    });
    expect(aplicar.mock.calls[0][0].movimentos[0].delta).toEqual(q(-2));
  });

  it('contagem que não muda nada não chama a função', async () => {
    const { svc, aplicar } = service({
      saldo: q(2),
      lotes: [{ dataFabricacao: '2026-06-08', numeroLote: 159, quantidade: q(2) }],
    });
    await svc.registrarContagem({
      cliente: 'Padaria',
      produto: 'Brioche',
      linhas: [{ dataFabricacao: '2026-06-08', quantidade: q(2) }],
    });
    expect(aplicar).not.toHaveBeenCalled();
  });

  it('contagem manda o plano com origem ajuste_manual', async () => {
    const { svc, aplicar } = service({
      saldo: q(7),
      lotes: [{ dataFabricacao: '2026-06-08', numeroLote: 159, quantidade: q(2) }],
    });
    aplicar.mockResolvedValueOnce({ saldo: q(1), movimentoIds: ['a', 'b'] });
    await svc.registrarContagem({
      cliente: 'Padaria',
      produto: 'Brioche',
      linhas: [{ dataFabricacao: '2026-06-08', quantidade: q(1) }],
    });
    const movimentos = aplicar.mock.calls[0][0].movimentos;
    expect(movimentos.every((m: { origem: string }) => m.origem === 'ajuste_manual')).toBe(true);
    expect(movimentos.map((m: { dataFabricacao: string | null }) => m.dataFabricacao)).toEqual([
      '2026-06-08',
      null,
    ]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/services/estoque-lote-service.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

O construtor recebe o gateway para o teste. A instância exportada usa `EstoqueSaldoLoteRepository`, `estoqueResolverService` e `estoqueRepository.findSaldo`.

`aplicarDelta` resolve ids, lê o saldo (zero se não houver linha), calcula o saldo com `somarQuantidades(atual, delta, allowNegative)` e o delta aplicado com `calcularDelta(atual, saldo)`. Se o delta aplicado for todo zero, devolve o registro atual sem chamar a função. Data preenchida gera o número com `loteFromDataFabricacaoEtiqueta`; data inválida lança `Data de fabricação inválida.` A função recebe um movimento só.

`registrarContagem` lista os lotes, lê o total, chama `planejarContagem`. Plano vazio devolve o registro atual. Senão chama a função com `origem: 'ajuste_manual'` e o `criadoPor`.

`listarLotes` lê o total e as linhas e devolve `calcularSemLote`.

`EstoqueSaldoLoteRepository.listar` seleciona `data_fabricacao, numero_lote, caixas, pacotes, unidades, kg` ordenado por data. `aplicar` chama `supabase.rpc('aplicar_movimentos_estoque_lote', { p_tipo_estoque_id, p_produto_id, p_movimentos })`. Cada movimento no JSON usa `deltaCaixas`, `deltaPacotes`, `deltaUnidades`, `deltaKg`, `origem`, `dataFabricacao`, `numeroLote`, `embalagemLoteId`, `clienteDestino`, `criadoPor`. A resposta traz `movimentoIds`. O primeiro id volta em `movimentoId`.

O registro devolvido usa `cliente` e `produto` recebidos e a quantidade resultante.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/services/estoque-lote-service.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/data/estoque/EstoqueSaldoLoteRepository.ts src/lib/services/estoque-lote-service.ts src/lib/services/estoque-lote-service.test.ts
git commit -m "feat(estoque): aplica delta e contagem por lote"
```
