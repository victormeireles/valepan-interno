# Controle de mofo — tabela e módulo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar as quatro tabelas, o bucket de fotos e o módulo `interno_controle_mofo`.

**Architecture:** Uma migration segue o RLS de `reclamacoes`: autenticado lê e escreve, só admin apaga. O cron usa `service_role`. O catálogo TypeScript e o teste de contagem passam a conhecer o módulo. Não aplicar no projeto remoto.

**Ordem:** depois de `2026-12-02-controle-mofo-regras.md`. Antes de `2026-12-02-controle-mofo-registro.md`.

**Tech Stack:** Postgres, Supabase RLS, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-controle-mofo-design.md`

## Global Constraints

- RLS ligado. `SELECT`, `INSERT` e `UPDATE` para `authenticated`. `DELETE` com `(SELECT is_admin())`.
- Sem `SECURITY DEFINER`. Sem política para `anon`.
- Bucket `controle-mofo` privado, JPEG, 4194304 bytes.
- Módulo `interno_controle_mofo`, grupo `producao`, rótulo `Produção · Controle de mofo`, curto `Mofo`.
- Ajuda: `Ler abre a fila, o histórico e o clima. Editar lança, confere e corrige os números de um dia. Administrar vale como ler e editar, e muda os cortes.`
- Não aplicar a migration no remoto. O arquivo versionado é o entregável.
- `npx vitest run src/lib/auth/interno-modulos-catalog.test.ts`

## File structure

- `supabase/migrations/20261202220000_controle_mofo.sql`
- `src/lib/auth/interno-modulos-catalog.ts`
- `src/lib/auth/interno-modulos-catalog.test.ts`

---

### Task 1: Migration

**Files:**
- Create: `supabase/migrations/20261202220000_controle_mofo.sql`

**Interfaces:**
- Consumes: `public.produtos(id)`, `public.is_admin()`
- Produces: `controle_mofo_pacotes`, `controle_mofo_olhadas`, `controle_mofo_clima_dias`, `controle_mofo_clima_config`, bucket `controle-mofo`, linha em `public.modulos`

- [ ] **Step 1: Write the migration**

`produto_id` referencia `public.produtos`. Não há único de produto com data. Os três números do clima são todos nulos ou todos preenchidos. A config nasce com 5, 25 e 33.

```sql
CREATE TABLE public.controle_mofo_pacotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  produto_id uuid NOT NULL REFERENCES public.produtos(id),
  data_producao date NOT NULL,
  situacao text NOT NULL DEFAULT 'em_observacao'
    CHECK (situacao IN ('em_observacao', 'mofou', 'encerrado')),
  foto_lancamento_path text,
  observacao_lancamento text,
  data_mofo date,
  foto_mofo_path text,
  observacao_mofo text,
  encerramento_motivo text
    CHECK (encerramento_motivo IS NULL OR encerramento_motivo IN ('nao_localizado', 'parou_de_acompanhar')),
  observacao_encerramento text,
  criado_por uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (data_mofo IS NULL OR data_mofo >= data_producao),
  CHECK (
    (situacao = 'em_observacao' AND data_mofo IS NULL AND encerramento_motivo IS NULL)
    OR (situacao = 'mofou' AND data_mofo IS NOT NULL AND encerramento_motivo IS NULL)
    OR (situacao = 'encerrado' AND data_mofo IS NULL AND encerramento_motivo IS NOT NULL)
  )
);

CREATE INDEX controle_mofo_pacotes_situacao_idx
  ON public.controle_mofo_pacotes (situacao, data_producao DESC);

CREATE TABLE public.controle_mofo_olhadas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pacote_id uuid NOT NULL REFERENCES public.controle_mofo_pacotes(id) ON DELETE CASCADE,
  usuario_id uuid NOT NULL REFERENCES auth.users(id),
  olhado_em timestamptz NOT NULL DEFAULT now(),
  tipo text NOT NULL CHECK (tipo IN ('lancamento', 'conforme', 'mofo', 'encerramento'))
);

CREATE INDEX controle_mofo_olhadas_pacote_idx
  ON public.controle_mofo_olhadas (pacote_id, olhado_em);

CREATE TABLE public.controle_mofo_clima_dias (
  data date PRIMARY KEY,
  temp_min numeric,
  temp_max numeric,
  chuva_mm numeric,
  origem text CHECK (origem IS NULL OR origem IN ('job', 'nutricao')),
  chuva_rotulo text CHECK (chuva_rotulo IS NULL OR chuva_rotulo IN ('sem_chuva', 'moderada', 'forte')),
  calor_forte boolean,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_por uuid REFERENCES auth.users(id),
  CHECK (
    (temp_min IS NULL AND temp_max IS NULL AND chuva_mm IS NULL AND chuva_rotulo IS NULL AND calor_forte IS NULL)
    OR (temp_min IS NOT NULL AND temp_max IS NOT NULL AND chuva_mm IS NOT NULL AND chuva_rotulo IS NOT NULL AND calor_forte IS NOT NULL)
  )
);

CREATE TABLE public.controle_mofo_clima_config (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  moderada_mm numeric NOT NULL DEFAULT 5,
  forte_mm numeric NOT NULL DEFAULT 25,
  calor_c numeric NOT NULL DEFAULT 33,
  ultima_busca_em timestamptz
);

INSERT INTO public.controle_mofo_clima_config (id) VALUES (1);

ALTER TABLE public.controle_mofo_pacotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.controle_mofo_olhadas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.controle_mofo_clima_dias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.controle_mofo_clima_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY controle_mofo_pacotes_select ON public.controle_mofo_pacotes
  FOR SELECT TO authenticated USING (true);
CREATE POLICY controle_mofo_pacotes_insert ON public.controle_mofo_pacotes
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY controle_mofo_pacotes_update ON public.controle_mofo_pacotes
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY controle_mofo_pacotes_delete ON public.controle_mofo_pacotes
  FOR DELETE TO authenticated USING ((SELECT is_admin()));

CREATE POLICY controle_mofo_olhadas_select ON public.controle_mofo_olhadas
  FOR SELECT TO authenticated USING (true);
CREATE POLICY controle_mofo_olhadas_insert ON public.controle_mofo_olhadas
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY controle_mofo_olhadas_update ON public.controle_mofo_olhadas
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY controle_mofo_olhadas_delete ON public.controle_mofo_olhadas
  FOR DELETE TO authenticated USING ((SELECT is_admin()));

CREATE POLICY controle_mofo_clima_dias_select ON public.controle_mofo_clima_dias
  FOR SELECT TO authenticated USING (true);
CREATE POLICY controle_mofo_clima_dias_insert ON public.controle_mofo_clima_dias
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY controle_mofo_clima_dias_update ON public.controle_mofo_clima_dias
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY controle_mofo_clima_dias_delete ON public.controle_mofo_clima_dias
  FOR DELETE TO authenticated USING ((SELECT is_admin()));

CREATE POLICY controle_mofo_clima_config_select ON public.controle_mofo_clima_config
  FOR SELECT TO authenticated USING (true);
CREATE POLICY controle_mofo_clima_config_update ON public.controle_mofo_clima_config
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('controle-mofo', 'controle-mofo', false, 4194304, ARRAY['image/jpeg']::text[])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.modulos (
  id, aplicativo, grupo, grupo_rotulo, grupo_descricao, grupo_ordem,
  rotulo, rotulo_curto, ajuda
) VALUES (
  'interno_controle_mofo',
  'interno',
  'producao',
  'Produção (app interno)',
  'Chão de fábrica, etiquetas, insumos e configurações.',
  6,
  'Produção · Controle de mofo',
  'Mofo',
  'Ler abre a fila, o histórico e o clima. Editar lança, confere e corrige os números de um dia. Administrar vale como ler e editar, e muda os cortes.'
);
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/20261202220000_controle_mofo.sql
git commit -m "feat(mofo): cria tabelas, bucket e módulo do controle de mofo."
```

---

### Task 2: Catálogo

**Files:**
- Modify: `src/lib/auth/interno-modulos-catalog.ts`
- Modify: `src/lib/auth/interno-modulos-catalog.test.ts`

**Interfaces:**
- Consumes: `MODULOS_INTERNO`
- Produces: `'interno_controle_mofo'` no array e no tipo `InternoModuloId`

- [ ] **Step 1: Write the failing assertion**

Em `interno-modulos-catalog.test.ts`, trocar o comprimento 13 por 14 e acrescentar:

```ts
expect(MODULOS_INTERNO).toContain('interno_controle_mofo');
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/auth/interno-modulos-catalog.test.ts`
Expected: FAIL, comprimento 13 e id ausente

- [ ] **Step 3: Add the id**

Em `MODULOS_INTERNO`, depois de `interno_reclamacoes`:

```ts
'interno_controle_mofo',
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/auth/interno-modulos-catalog.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/interno-modulos-catalog.ts src/lib/auth/interno-modulos-catalog.test.ts
git commit -m "feat(mofo): registra o módulo no catálogo interno."
```
