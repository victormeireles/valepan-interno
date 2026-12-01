CREATE TABLE public.producao_perdas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  etapa text NOT NULL CHECK (etapa IN ('fermentacao', 'forno', 'embalagem')),
  data date NOT NULL,
  turno_id uuid NOT NULL REFERENCES public.pessoas_turnos(id),
  produto_id uuid NULL REFERENCES public.produtos(id),
  quantidade numeric(12,3) NOT NULL,
  observacao text NULL,
  foto_url text NOT NULL,
  foto_id text NOT NULL,
  foto_uploaded_at timestamptz NOT NULL,
  criado_por uuid NULL REFERENCES public.usuarios(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT producao_perdas_produto_chk CHECK (
    (etapa IN ('fermentacao', 'forno') AND produto_id IS NOT NULL)
    OR (etapa = 'embalagem' AND produto_id IS NULL)
  ),
  CONSTRAINT producao_perdas_quantidade_chk CHECK (
    quantidade > 0
    AND (
      (etapa = 'embalagem' AND scale(quantidade) <= 3)
      OR (etapa IN ('fermentacao', 'forno') AND quantidade = trunc(quantidade) AND quantidade >= 1)
    )
  ),
  CONSTRAINT producao_perdas_observacao_chk CHECK (
    observacao IS NULL OR char_length(observacao) <= 500
  )
);

CREATE INDEX producao_perdas_etapa_data_created_at_idx
  ON public.producao_perdas (etapa, data DESC, created_at DESC);

CREATE INDEX producao_perdas_turno_id_idx
  ON public.producao_perdas (turno_id);

CREATE INDEX producao_perdas_produto_id_idx
  ON public.producao_perdas (produto_id);

CREATE INDEX producao_perdas_criado_por_idx
  ON public.producao_perdas (criado_por);

ALTER TABLE public.producao_perdas ENABLE ROW LEVEL SECURITY;

CREATE POLICY producao_perdas_select ON public.producao_perdas
  FOR SELECT TO authenticated
  USING (true);

CREATE POLICY producao_perdas_insert ON public.producao_perdas
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY producao_perdas_update ON public.producao_perdas
  FOR UPDATE TO authenticated
  USING (criado_por = (SELECT auth.uid()) OR (SELECT is_admin()))
  WITH CHECK (criado_por = (SELECT auth.uid()) OR (SELECT is_admin()));

CREATE POLICY producao_perdas_delete ON public.producao_perdas
  FOR DELETE TO authenticated
  USING ((SELECT is_admin()));
