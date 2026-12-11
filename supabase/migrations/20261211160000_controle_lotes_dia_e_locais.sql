ALTER TABLE public.controle_mofo_pacotes
  DROP CONSTRAINT controle_mofo_pacotes_mofo_local_check;

ALTER TABLE public.controle_mofo_pacotes
  ALTER COLUMN mofo_local TYPE text[]
  USING (
    CASE
      WHEN mofo_local IS NULL THEN NULL
      ELSE ARRAY[mofo_local]::text[]
    END
  );

ALTER TABLE public.controle_mofo_pacotes
  ADD CONSTRAINT controle_mofo_pacotes_mofo_local_check
  CHECK (
    mofo_local IS NULL
    OR (
      nao_conformidade_tipo = 'mofo'
      AND cardinality(mofo_local) BETWEEN 1 AND 4
      AND mofo_local <@ ARRAY['em_cima', 'lateral', 'embaixo', 'dentro']::text[]
    )
  );

CREATE TABLE public.controle_mofo_dias (
  data date PRIMARY KEY,
  contexto text NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  atualizado_por uuid REFERENCES auth.users(id),
  CHECK (char_length(btrim(contexto)) > 0)
);

ALTER TABLE public.controle_mofo_dias ENABLE ROW LEVEL SECURITY;

CREATE POLICY controle_mofo_dias_select ON public.controle_mofo_dias
  FOR SELECT TO authenticated USING (true);
CREATE POLICY controle_mofo_dias_insert ON public.controle_mofo_dias
  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY controle_mofo_dias_update ON public.controle_mofo_dias
  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY controle_mofo_dias_delete ON public.controle_mofo_dias
  FOR DELETE TO authenticated USING ((SELECT is_admin()));
