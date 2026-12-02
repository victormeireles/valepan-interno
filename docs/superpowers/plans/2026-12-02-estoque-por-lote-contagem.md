# Estoque por lote — contagem e rótulo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Calcular Sem lote, o plano de movimentos da contagem e o rótulo `Lote 159 · 08/06/2026`.

**Architecture:** Funções puras em `src/domain/estoque`. Não gravam no banco. Depende de `2026-12-02-estoque-por-lote.md`. A gravação continua em `2026-12-02-estoque-por-lote-gravacao.md`.

**Tech Stack:** TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-estoque-por-lote-design.md`

**Ordem:** depois do domínio da data e da chave, antes da gravação.

## Global Constraints

- Sem lote é total menos a soma dos lotes, campo a campo, e pode ser negativo.
- Lista vazia zera o produto. Nada mudou produz lista vazia de movimentos.
- Ordem dos movimentos: data de fabricação crescente, ajuste sem data por último.
- Mensagens fechadas: `Informe a data de fabricação.`, `Data de fabricação inválida.`, `Data de fabricação repetida.`, `Quantidade do lote não pode ser negativa.`
- `2026-06-08` é o lote 159. `2026-06-10` é o lote 161.

---

### Task 1: Sem lote, contagem e rótulo

**Files:**
- Create: `src/domain/estoque/estoque-saldo-lote-calculo.ts`
- Test: `src/domain/estoque/estoque-saldo-lote-calculo.test.ts`
- Create: `src/domain/estoque/rotulo-lote-estoque.ts`
- Test: `src/domain/estoque/rotulo-lote-estoque.test.ts`

**Interfaces:**
- Consumes: `Quantidade` de `@/domain/types/inventario`, `loteFromDataFabricacaoEtiqueta`
- Produces:

```ts
export type LinhaContagem = { dataFabricacao: string; quantidade: Quantidade };
export type MovimentoPlanejado = {
  delta: Quantidade;
  dataFabricacao: string | null;
  numeroLote: number | null;
};

export function calcularSemLote(
  total: Quantidade,
  lotes: { quantidade: Quantidade }[],
): Quantidade

export function erroLinhasContagem(linhas: LinhaContagem[]): string | null

export function planejarContagem(input: {
  totalAtual: Quantidade;
  lotesAtuais: { dataFabricacao: string; numeroLote: number; quantidade: Quantidade }[];
  linhas: LinhaContagem[];
}): MovimentoPlanejado[]

export function rotuloLoteEstoque(numeroLote: number, dataFabricacao: string): string
```

`erroLinhasContagem` devolve `null` para lista vazia. Mensagens: `Informe a data de fabricação.`, `Data de fabricação inválida.`, `Data de fabricação repetida.`, `Quantidade do lote não pode ser negativa.` `planejarContagem` lança `Error` com essa mensagem. Lista vazia planeja a baixa de cada lote atual e de Sem lote. Nada mudou devolve `[]`. Ordem: data crescente, ajuste sem data por último.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, expect, it } from 'vitest';
import { calcularSemLote, erroLinhasContagem, planejarContagem } from './estoque-saldo-lote-calculo';
import { rotuloLoteEstoque } from './rotulo-lote-estoque';

const q = (caixas: number, pacotes = 0, unidades = 0, kg = 0) => ({
  caixas, pacotes, unidades, kg,
});

describe('calcularSemLote', () => {
  it('fecha a conta e aceita negativo', () => {
    expect(calcularSemLote(q(8), [{ quantidade: q(10) }])).toEqual(q(-2));
    expect(calcularSemLote(q(10, 1), [])).toEqual(q(10, 1));
  });
});

describe('planejarContagem', () => {
  const lote = {
    dataFabricacao: '2026-06-08',
    numeroLote: 159,
    quantidade: q(2),
  };

  it('não grava quando a contagem repete o saldo e Sem lote está zerado', () => {
    expect(
      planejarContagem({
        totalAtual: q(2),
        lotesAtuais: [lote],
        linhas: [{ dataFabricacao: '2026-06-08', quantidade: q(2) }],
      }),
    ).toEqual([]);
  });

  it('substitui lotes, inclui lote novo e zera Sem lote por último', () => {
    expect(
      planejarContagem({
        totalAtual: q(7),
        lotesAtuais: [lote],
        linhas: [
          { dataFabricacao: '2026-06-10', quantidade: q(3) },
          { dataFabricacao: '2026-06-08', quantidade: q(1) },
        ],
      }),
    ).toEqual([
      { delta: q(-1), dataFabricacao: '2026-06-08', numeroLote: 159 },
      { delta: q(3), dataFabricacao: '2026-06-10', numeroLote: 161 },
      { delta: q(-5), dataFabricacao: null, numeroLote: null },
    ]);
  });

  it('lista vazia zera lotes e Sem lote', () => {
    const plano = planejarContagem({
      totalAtual: q(7),
      lotesAtuais: [lote],
      linhas: [],
    });
    expect(plano).toEqual([
      { delta: q(-2), dataFabricacao: '2026-06-08', numeroLote: 159 },
      { delta: q(-5), dataFabricacao: null, numeroLote: null },
    ]);
  });

  it('recusa data repetida, inválida, vazia e quantidade negativa', () => {
    expect(erroLinhasContagem([
      { dataFabricacao: '2026-06-08', quantidade: q(1) },
      { dataFabricacao: '2026-06-08', quantidade: q(2) },
    ])).toBe('Data de fabricação repetida.');
    expect(erroLinhasContagem([{ dataFabricacao: '', quantidade: q(1) }])).toBe(
      'Informe a data de fabricação.',
    );
    expect(erroLinhasContagem([{ dataFabricacao: '2026-02-30', quantidade: q(1) }])).toBe(
      'Data de fabricação inválida.',
    );
    expect(erroLinhasContagem([{ dataFabricacao: '2026-06-08', quantidade: q(-1) }])).toBe(
      'Quantidade do lote não pode ser negativa.',
    );
    expect(() =>
      planejarContagem({ totalAtual: q(0), lotesAtuais: [], linhas: [
        { dataFabricacao: '2026-06-08', quantidade: q(1) },
        { dataFabricacao: '2026-06-08', quantidade: q(1) },
      ] }),
    ).toThrow('Data de fabricação repetida.');
  });
});

describe('rotuloLoteEstoque', () => {
  it('mostra número e data em pt-BR', () => {
    expect(rotuloLoteEstoque(159, '2026-06-08')).toBe('Lote 159 · 08/06/2026');
  });
});
```

`2026-06-10` é o dia 161. O teste já usa esse número.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/estoque/estoque-saldo-lote-calculo.test.ts src/domain/estoque/rotulo-lote-estoque.test.ts`
Expected: FAIL, módulos inexistentes

- [ ] **Step 3: Write minimal implementation**

`calcularSemLote` soma os lotes com `somarQuantidades(..., true)` e subtrai do total, com kg em 3 casas, sem clamp. `erroLinhasContagem` percorre as linhas nessa ordem de mensagens: data em branco, data que não gera número, data repetida, qualquer quantidade negativa ou não finita. `planejarContagem` lança se houver erro. Delta de lote existente é quantidade nova menos atual. Lote ausente da lista gera delta negativo da quantidade atual. Lote novo gera a quantidade inteira. Sem lote diferente de zero gera um movimento sem data com o delta que o leva a zero. Omitir delta todo zerado. Ordenar por `dataFabricacao`, nulos no fim.

`rotuloLoteEstoque` fatia `YYYY-MM-DD` e devolve `Lote ${numero} · ${dia}/${mes}/${ano}` sem `Date`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/estoque/estoque-saldo-lote-calculo.test.ts src/domain/estoque/rotulo-lote-estoque.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/estoque/estoque-saldo-lote-calculo.ts src/domain/estoque/estoque-saldo-lote-calculo.test.ts src/domain/estoque/rotulo-lote-estoque.ts src/domain/estoque/rotulo-lote-estoque.test.ts
git commit -m "feat(estoque): planeja a contagem por lote e o rótulo"
```

---
