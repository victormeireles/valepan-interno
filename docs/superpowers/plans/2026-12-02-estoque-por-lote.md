# Estoque por lote — domínio

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Calcular a data de fabricação a partir do número do lote e resolver a chave data/número.

**Architecture:** Funções puras resolvem a data a partir do número e a chave do lote. Sem lote e a contagem ficam em `2026-12-02-estoque-por-lote-contagem.md`. Tabela, serviço, integração e tela vêm depois, nessa ordem.

**Ordem:** este plano, depois contagem, tabela, serviço, integração e tela.

**Tech Stack:** Next.js 15, TypeScript, Vitest, Supabase Postgres.

**Spec:** `docs/superpowers/specs/2026-12-02-estoque-por-lote-design.md`

## Global Constraints

- Total continua em `estoque_saldos`, uma linha por tipo de estoque e produto.
- Lote identificado vive em `estoque_saldo_lotes`. Sem lote é total menos a soma dos lotes e pode ser negativo.
- Identidade: tipo de estoque + produto + data. Número é o dia do ano, via `loteFromDataFabricacaoEtiqueta`.
- Pessoa digita a data. Número é calculado.
- Contagem absoluta substitui os lotes, a soma vira o total e Sem lote zera. Lista vazia zera o produto.
- Saída da tela exige data de fabricação, distinta da data da saída. Esse formulário é o plano da tela.
- API: `dataFabricacao` e `numeroLote` opcionais. Divergência, número inválido ou dia 366 fora de ano bissexto responde 400 e não grava.
- Só número: ano da data da saída; se o número for maior que o dia do ano da saída, ano anterior.
- Entrada e exclusão de embalagem usam `dataFabricacao` já copiada de `pedido.dataFabricacaoEtiqueta`. Exclusão continua origem `saida`.
- Movimento antigo fica com data e número vazios. Não há backfill.
- `embalagem_lote_id` continua sendo o lote de processo.
- RLS de `estoque_saldo_lotes` igual a `estoque_saldos`: sem acesso de `anon` nem `authenticated`, execute só `service_role`. Função sem `SECURITY DEFINER`.
- Não cria módulo. Permissão segue `interno_estoque`.
- Não aplicar a migration no projeto remoto. O arquivo versionado é o entregável.
- `createStockAction`, `PATCH /api/estoque/item` e `POST /api/producao/saidas/[rowId]/partial` continuam no total, sem lote. Não redesenhar.
- Painel de TV fora. Tela de saídas antiga fora.
- Arquivo perto de 400 linhas se divide. Testes com Vitest: `npx vitest run <arquivo>`.

## File structure

- `src/domain/estoque/data-fabricacao-from-numero-lote.ts` — número + data da saída → data
- `src/domain/estoque/estoque-lote-chave.ts` — vazio, válido ou recusa

---

### Task 1: Data a partir do número

**Files:**
- Create: `src/domain/estoque/data-fabricacao-from-numero-lote.ts`
- Test: `src/domain/estoque/data-fabricacao-from-numero-lote.test.ts`

**Interfaces:**
- Consumes: `loteFromDataFabricacaoEtiqueta(data: string | null | undefined): number | undefined`
- Produces: `dataFabricacaoFromNumeroLote(numeroLote: number, dataReferencia: string): string`. Lança `Error('Número de lote inválido')`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { dataFabricacaoFromNumeroLote } from './data-fabricacao-from-numero-lote';

describe('dataFabricacaoFromNumeroLote', () => {
  it('usa o ano da saída quando o dia não é futuro', () => {
    expect(dataFabricacaoFromNumeroLote(159, '2026-06-08')).toBe('2026-06-08');
    expect(dataFabricacaoFromNumeroLote(1, '2026-01-01')).toBe('2026-01-01');
  });

  it('volta um ano quando o número é posterior ao dia da saída', () => {
    expect(dataFabricacaoFromNumeroLote(360, '2027-01-10')).toBe('2026-12-26');
    expect(dataFabricacaoFromNumeroLote(159, '2026-06-01')).toBe('2025-06-08');
  });

  it('aceita 366 só em ano bissexto', () => {
    expect(dataFabricacaoFromNumeroLote(366, '2024-12-31')).toBe('2024-12-31');
    expect(dataFabricacaoFromNumeroLote(366, '2025-01-05')).toBe('2024-12-31');
    expect(() => dataFabricacaoFromNumeroLote(366, '2026-01-05')).toThrow(
      'Número de lote inválido',
    );
  });

  it('recusa número fora de 1 a 366 e data de referência inválida', () => {
    expect(() => dataFabricacaoFromNumeroLote(0, '2026-06-08')).toThrow(
      'Número de lote inválido',
    );
    expect(() => dataFabricacaoFromNumeroLote(367, '2026-06-08')).toThrow(
      'Número de lote inválido',
    );
    expect(() => dataFabricacaoFromNumeroLote(1.5, '2026-06-08')).toThrow(
      'Número de lote inválido',
    );
    expect(() => dataFabricacaoFromNumeroLote(159, '08/06/2026')).toThrow(
      'Número de lote inválido',
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/estoque/data-fabricacao-from-numero-lote.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

Calcular o dia do ano com `loteFromDataFabricacaoEtiqueta`. Se `numeroLote` for maior que esse dia, usar o ano anterior. Montar `YYYY-MM-DD` somando `numeroLote - 1` dias a 1º de janeiro em UTC. Conferir de novo com `loteFromDataFabricacaoEtiqueta`; se não bater, lançar o mesmo erro.

```ts
import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';

const ERRO = 'Número de lote inválido';

export function dataFabricacaoFromNumeroLote(
  numeroLote: number,
  dataReferencia: string,
): string {
  if (!Number.isInteger(numeroLote) || numeroLote < 1 || numeroLote > 366) {
    throw new Error(ERRO);
  }
  const diaReferencia = loteFromDataFabricacaoEtiqueta(dataReferencia);
  const anoReferencia = Number(dataReferencia.slice(0, 4));
  if (diaReferencia == null || !Number.isInteger(anoReferencia)) {
    throw new Error(ERRO);
  }
  const ano = numeroLote > diaReferencia ? anoReferencia - 1 : anoReferencia;
  const data = new Date(Date.UTC(ano, 0, numeroLote));
  const iso = data.toISOString().slice(0, 10);
  if (loteFromDataFabricacaoEtiqueta(iso) !== numeroLote) {
    throw new Error(ERRO);
  }
  return iso;
}
```

`Date.UTC(ano, 0, numeroLote)` trata o dia 366 como 31/12 em ano bissexto e como 01/01 do ano seguinte em ano comum. A conferência final rejeita esse segundo caso.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/estoque/data-fabricacao-from-numero-lote.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/estoque/data-fabricacao-from-numero-lote.ts src/domain/estoque/data-fabricacao-from-numero-lote.test.ts
git commit -m "feat(estoque): calcula a data de fabricação a partir do número do lote"
```

---

### Task 2: Chave do lote

**Files:**
- Create: `src/domain/estoque/estoque-lote-chave.ts`
- Test: `src/domain/estoque/estoque-lote-chave.test.ts`

**Interfaces:**
- Consumes: `loteFromDataFabricacaoEtiqueta`, `dataFabricacaoFromNumeroLote`
- Produces:

```ts
export type LoteResolvido = { dataFabricacao: string; numeroLote: number };
export type ResultadoLoteChave =
  | { status: 'vazio' }
  | { status: 'valido'; lote: LoteResolvido }
  | { status: 'recusado'; motivo: string };

export function resolverLoteChave(input: {
  dataFabricacao?: string | null;
  numeroLote?: number | null;
  dataReferencia?: string | null;
}): ResultadoLoteChave
```

Motivos fechados: `Data de fabricação inválida.`, `Número de lote inválido.`, `Data e número de lote não batem.`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { resolverLoteChave } from './estoque-lote-chave';

describe('resolverLoteChave', () => {
  it('fica vazio sem data e sem número', () => {
    expect(resolverLoteChave({})).toEqual({ status: 'vazio' });
    expect(resolverLoteChave({ dataFabricacao: '  ', numeroLote: null })).toEqual({
      status: 'vazio',
    });
  });

  it('calcula o número quando só a data vem', () => {
    expect(resolverLoteChave({ dataFabricacao: '2026-06-08' })).toEqual({
      status: 'valido',
      lote: { dataFabricacao: '2026-06-08', numeroLote: 159 },
    });
  });

  it('calcula a data quando só o número vem', () => {
    expect(
      resolverLoteChave({ numeroLote: 360, dataReferencia: '2027-01-10' }),
    ).toEqual({
      status: 'valido',
      lote: { dataFabricacao: '2026-12-26', numeroLote: 360 },
    });
  });

  it('aceita os dois quando batem e recusa quando divergem', () => {
    expect(
      resolverLoteChave({ dataFabricacao: '2026-06-08', numeroLote: 159 }),
    ).toEqual({
      status: 'valido',
      lote: { dataFabricacao: '2026-06-08', numeroLote: 159 },
    });
    expect(
      resolverLoteChave({ dataFabricacao: '2026-06-08', numeroLote: 160 }),
    ).toEqual({ status: 'recusado', motivo: 'Data e número de lote não batem.' });
  });

  it('recusa data inválida, número inválido e número sem data de referência', () => {
    expect(resolverLoteChave({ dataFabricacao: '2026-02-30' })).toEqual({
      status: 'recusado',
      motivo: 'Data de fabricação inválida.',
    });
    expect(resolverLoteChave({ numeroLote: 0, dataReferencia: '2026-06-08' })).toEqual({
      status: 'recusado',
      motivo: 'Número de lote inválido.',
    });
    expect(resolverLoteChave({ numeroLote: 159 })).toEqual({
      status: 'recusado',
      motivo: 'Número de lote inválido.',
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/estoque/estoque-lote-chave.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

```ts
import { loteFromDataFabricacaoEtiqueta } from '@/domain/embalagem/lote-from-data-fabricacao';
import { dataFabricacaoFromNumeroLote } from './data-fabricacao-from-numero-lote';

export type LoteResolvido = { dataFabricacao: string; numeroLote: number };
export type ResultadoLoteChave =
  | { status: 'vazio' }
  | { status: 'valido'; lote: LoteResolvido }
  | { status: 'recusado'; motivo: string };

function ausente(valor: string | null | undefined): boolean {
  return valor == null || valor.trim() === '';
}

export function resolverLoteChave(input: {
  dataFabricacao?: string | null;
  numeroLote?: number | null;
  dataReferencia?: string | null;
}): ResultadoLoteChave {
  const data = ausente(input.dataFabricacao) ? null : input.dataFabricacao!.trim();
  const numero = input.numeroLote == null ? null : input.numeroLote;
  if (!data && numero == null) return { status: 'vazio' };
  if (numero != null && (!Number.isInteger(numero) || numero < 1 || numero > 366)) {
    return { status: 'recusado', motivo: 'Número de lote inválido.' };
  }
  if (data) {
    const calculado = loteFromDataFabricacaoEtiqueta(data);
    if (calculado == null) {
      return { status: 'recusado', motivo: 'Data de fabricação inválida.' };
    }
    if (numero != null && numero !== calculado) {
      return { status: 'recusado', motivo: 'Data e número de lote não batem.' };
    }
    return { status: 'valido', lote: { dataFabricacao: data, numeroLote: calculado } };
  }
  try {
    const dataFabricacao = dataFabricacaoFromNumeroLote(numero!, input.dataReferencia ?? '');
    return { status: 'valido', lote: { dataFabricacao, numeroLote: numero! } };
  } catch {
    return { status: 'recusado', motivo: 'Número de lote inválido.' };
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/estoque/estoque-lote-chave.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/estoque/estoque-lote-chave.ts src/domain/estoque/estoque-lote-chave.test.ts
git commit -m "feat(estoque): resolve data e número do lote ou recusa"
```

---
