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
