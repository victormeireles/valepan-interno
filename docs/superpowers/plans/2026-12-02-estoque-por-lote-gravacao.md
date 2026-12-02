# Estoque por lote — tabela

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar a tabela de saldo por lote e a função que grava total, lote e movimento juntos.

**Architecture:** A migration cria `estoque_saldo_lotes` e a função `aplicar_movimentos_estoque_lote`. O serviço que a chama fica em `2026-12-02-estoque-por-lote-servico.md`. Depende de `2026-12-02-estoque-por-lote-contagem.md`.

**Tech Stack:** Next.js 15, TypeScript, Vitest, Supabase Postgres.

**Spec:** `docs/superpowers/specs/2026-12-02-estoque-por-lote-design.md`

**Ordem:** depois de `2026-12-02-estoque-por-lote-contagem.md`, antes de `2026-12-02-estoque-por-lote-servico.md`.

## Global Constraints

- Não aplicar a migration no remoto. Sem `SECURITY DEFINER`. RLS só para `service_role`.
- Sem lote não é linha. Linha zerada nas quatro quantidades é apagada. Linha negativa permanece.
- Delta enviado à função é o que de fato alterou o total (`calcularDelta` depois de `somarQuantidades`).
- Contagem sem mudança não chama a função. Plano usa origem `ajuste_manual`.
- Não cria módulo.

---

### Task 1: Tabela, colunas e função

**Files:**
- Create: `supabase/migrations/20261202190000_estoque_saldo_lotes.sql`
- Modify: `src/types/database.ts` (`estoque_movimentos` Row, Insert e Update; tabela nova antes de `estoque_saldos`; `Functions`)
- Modify: `src/domain/types/estoque-db.ts`
- Modify: `src/data/estoque/EstoqueRepository.ts` `mapMovimentoRow`

**Interfaces:**
- Produces: `EstoqueMovimentoRecord.dataFabricacao: string | null` e `numeroLote: number | null`
- Produces: RPC `aplicar_movimentos_estoque_lote(p_tipo_estoque_id uuid, p_produto_id uuid, p_movimentos jsonb) returns jsonb`

- [ ] **Step 1: Write the migration**

A migration não tem teste Vitest. O entregável é o SQL abaixo, mais os tipos que compilam.

```sql
CREATE TABLE public.estoque_saldo_lotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_estoque_id uuid NOT NULL REFERENCES public.tipos_estoque(id),
  produto_id uuid NOT NULL REFERENCES public.produtos(id),
  data_fabricacao date NOT NULL,
  numero_lote integer NOT NULL,
  caixas integer NOT NULL DEFAULT 0,
  pacotes integer NOT NULL DEFAULT 0,
  unidades integer NOT NULL DEFAULT 0,
  kg numeric(12, 3) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tipo_estoque_id, produto_id, data_fabricacao),
  CONSTRAINT estoque_saldo_lotes_numero_chk
    CHECK (numero_lote = EXTRACT(DOY FROM data_fabricacao)::integer)
);

CREATE INDEX estoque_saldo_lotes_tipo_produto_idx
  ON public.estoque_saldo_lotes (tipo_estoque_id, produto_id);

ALTER TABLE public.estoque_saldo_lotes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.estoque_saldo_lotes FROM anon, authenticated;
GRANT ALL ON TABLE public.estoque_saldo_lotes TO service_role;

ALTER TABLE public.estoque_movimentos
  ADD COLUMN data_fabricacao date,
  ADD COLUMN numero_lote integer,
  ADD CONSTRAINT estoque_movimentos_lote_chk CHECK (
    (data_fabricacao IS NULL AND numero_lote IS NULL)
    OR (
      data_fabricacao IS NOT NULL
      AND numero_lote = EXTRACT(DOY FROM data_fabricacao)::integer
    )
  );

CREATE OR REPLACE FUNCTION public.aplicar_movimentos_estoque_lote(
  p_tipo_estoque_id uuid,
  p_produto_id uuid,
  p_movimentos jsonb
) RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  mov jsonb;
  v_caixas integer;
  v_pacotes integer;
  v_unidades integer;
  v_kg numeric(12, 3);
  d_caixas integer;
  d_pacotes integer;
  d_unidades integer;
  d_kg numeric(12, 3);
  v_data date;
  v_numero integer;
  l_caixas integer;
  l_pacotes integer;
  l_unidades integer;
  l_kg numeric(12, 3);
  v_ids jsonb := '[]'::jsonb;
  v_id uuid;
BEGIN
  IF p_movimentos IS NULL OR jsonb_typeof(p_movimentos) <> 'array'
     OR jsonb_array_length(p_movimentos) = 0 THEN
    RAISE EXCEPTION 'Nenhum movimento para aplicar';
  END IF;

  INSERT INTO public.estoque_saldos (tipo_estoque_id, produto_id)
  VALUES (p_tipo_estoque_id, p_produto_id)
  ON CONFLICT (tipo_estoque_id, produto_id) DO NOTHING;

  SELECT caixas, pacotes, unidades, kg
    INTO v_caixas, v_pacotes, v_unidades, v_kg
  FROM public.estoque_saldos
  WHERE tipo_estoque_id = p_tipo_estoque_id AND produto_id = p_produto_id
  FOR UPDATE;

  FOR mov IN SELECT value FROM jsonb_array_elements(p_movimentos)
  LOOP
    IF (mov->>'origem') NOT IN ('embalagem', 'saida', 'ajuste_manual') THEN
      RAISE EXCEPTION 'Origem inválida';
    END IF;
    d_caixas := COALESCE((mov->>'deltaCaixas')::integer, 0);
    d_pacotes := COALESCE((mov->>'deltaPacotes')::integer, 0);
    d_unidades := COALESCE((mov->>'deltaUnidades')::integer, 0);
    d_kg := COALESCE((mov->>'deltaKg')::numeric, 0);

    IF NULLIF(mov->>'dataFabricacao', '') IS NULL THEN
      IF NULLIF(mov->>'numeroLote', '') IS NOT NULL THEN
        RAISE EXCEPTION 'Número de lote sem data';
      END IF;
      v_data := NULL;
      v_numero := NULL;
    ELSE
      v_data := (mov->>'dataFabricacao')::date;
      v_numero := EXTRACT(DOY FROM v_data)::integer;
      IF NULLIF(mov->>'numeroLote', '') IS NOT NULL
         AND (mov->>'numeroLote')::integer <> v_numero THEN
        RAISE EXCEPTION 'Data e número de lote não batem';
      END IF;

      SELECT caixas, pacotes, unidades, kg
        INTO l_caixas, l_pacotes, l_unidades, l_kg
      FROM public.estoque_saldo_lotes
      WHERE tipo_estoque_id = p_tipo_estoque_id
        AND produto_id = p_produto_id
        AND data_fabricacao = v_data
      FOR UPDATE;

      IF NOT FOUND THEN
        l_caixas := 0; l_pacotes := 0; l_unidades := 0; l_kg := 0;
      END IF;

      l_caixas := l_caixas + d_caixas;
      l_pacotes := l_pacotes + d_pacotes;
      l_unidades := l_unidades + d_unidades;
      l_kg := l_kg + d_kg;

      IF l_caixas = 0 AND l_pacotes = 0 AND l_unidades = 0 AND l_kg = 0 THEN
        DELETE FROM public.estoque_saldo_lotes
        WHERE tipo_estoque_id = p_tipo_estoque_id
          AND produto_id = p_produto_id
          AND data_fabricacao = v_data;
      ELSE
        INSERT INTO public.estoque_saldo_lotes (
          tipo_estoque_id, produto_id, data_fabricacao, numero_lote,
          caixas, pacotes, unidades, kg, updated_at
        ) VALUES (
          p_tipo_estoque_id, p_produto_id, v_data, v_numero,
          l_caixas, l_pacotes, l_unidades, l_kg, now()
        )
        ON CONFLICT (tipo_estoque_id, produto_id, data_fabricacao) DO UPDATE
        SET numero_lote = EXCLUDED.numero_lote,
            caixas = EXCLUDED.caixas,
            pacotes = EXCLUDED.pacotes,
            unidades = EXCLUDED.unidades,
            kg = EXCLUDED.kg,
            updated_at = now();
      END IF;
    END IF;

    v_caixas := v_caixas + d_caixas;
    v_pacotes := v_pacotes + d_pacotes;
    v_unidades := v_unidades + d_unidades;
    v_kg := v_kg + d_kg;

    INSERT INTO public.estoque_movimentos (
      tipo_estoque_id, produto_id,
      delta_caixas, delta_pacotes, delta_unidades, delta_kg,
      saldo_caixas, saldo_pacotes, saldo_unidades, saldo_kg,
      origem, embalagem_lote_id, cliente, criado_por,
      data_fabricacao, numero_lote
    ) VALUES (
      p_tipo_estoque_id, p_produto_id,
      d_caixas, d_pacotes, d_unidades, d_kg,
      v_caixas, v_pacotes, v_unidades, v_kg,
      (mov->>'origem')::public.estoque_movimento_origem,
      NULLIF(mov->>'embalagemLoteId', '')::uuid,
      NULLIF(mov->>'clienteDestino', ''),
      NULLIF(mov->>'criadoPor', '')::uuid,
      v_data, v_numero
    ) RETURNING id INTO v_id;

    v_ids := v_ids || to_jsonb(v_id);
  END LOOP;

  UPDATE public.estoque_saldos
  SET caixas = v_caixas, pacotes = v_pacotes, unidades = v_unidades,
      kg = v_kg, updated_at = now()
  WHERE tipo_estoque_id = p_tipo_estoque_id AND produto_id = p_produto_id;

  RETURN jsonb_build_object(
    'caixas', v_caixas, 'pacotes', v_pacotes, 'unidades', v_unidades,
    'kg', v_kg, 'movimentoIds', v_ids
  );
END;
$$;

REVOKE ALL ON FUNCTION public.aplicar_movimentos_estoque_lote(uuid, uuid, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.aplicar_movimentos_estoque_lote(uuid, uuid, jsonb)
  TO service_role;
```

Não usar `SECURITY DEFINER`. Não inserir linha em `modulos`. Não aplicar no remoto.

- [ ] **Step 2: Atualizar os tipos**

Em `estoque_movimentos` Row, Insert e Update, acrescentar `data_fabricacao: string | null` e `numero_lote: number | null` (Insert e Update opcionais). Em `EstoqueMovimentoRecord`, os mesmos campos em camelCase, ambos `string | null` e `number | null`. `mapMovimentoRow` copia `row.data_fabricacao` e `row.numero_lote`, usando `null` quando vierem vazios.

Inserir a tabela `estoque_saldo_lotes` no tipo `Database` com as colunas do SQL. Em `Functions`, acrescentar:

```ts
aplicar_movimentos_estoque_lote: {
  Args: {
    p_tipo_estoque_id: string
    p_produto_id: string
    p_movimentos: Json
  }
  Returns: Json
}
```

- [ ] **Step 3: Compile**

Run: `npx tsc --noEmit --pretty false --incremental false`
Expected: sem erro novo em `database.ts`, `estoque-db.ts` ou `EstoqueRepository.ts`

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/20261202190000_estoque_saldo_lotes.sql src/types/database.ts src/domain/types/estoque-db.ts src/data/estoque/EstoqueRepository.ts
git commit -m "feat(estoque): cria o saldo por lote e a função que grava junto"
```

---
