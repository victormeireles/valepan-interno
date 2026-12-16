ALTER TABLE public.pessoas_colaboradores
  ADD COLUMN IF NOT EXISTS rhid_person_id bigint,
  ADD COLUMN IF NOT EXISTS rhid_vinculo_em timestamptz,
  ADD COLUMN IF NOT EXISTS rhid_vinculo_origem text;

ALTER TABLE public.pessoas_colaboradores
  DROP CONSTRAINT IF EXISTS pessoas_colaboradores_rhid_origem_chk;

ALTER TABLE public.pessoas_colaboradores
  ADD CONSTRAINT pessoas_colaboradores_rhid_origem_chk
  CHECK (
    rhid_vinculo_origem IS NULL
    OR rhid_vinculo_origem IN ('cpf_auto', 'manual')
  );

CREATE UNIQUE INDEX IF NOT EXISTS pessoas_colaboradores_rhid_person_id_uidx
  ON public.pessoas_colaboradores (rhid_person_id)
  WHERE rhid_person_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.pessoas_rhid_pessoas (
  rhid_person_id bigint PRIMARY KEY,
  nome text NOT NULL,
  cpf text,
  pis text,
  rhid_department_id bigint,
  status integer,
  synced_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pessoas_rhid_pessoas_pis_idx
  ON public.pessoas_rhid_pessoas (pis);

CREATE INDEX IF NOT EXISTS pessoas_rhid_pessoas_cpf_idx
  ON public.pessoas_rhid_pessoas (cpf);

CREATE TABLE IF NOT EXISTS public.pessoas_rhid_departamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rhid_department_id bigint NOT NULL UNIQUE,
  nome text NOT NULL,
  setor_id uuid REFERENCES public.pessoas_setores (id),
  synced_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pessoas_ponto_batidas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  colaborador_id uuid REFERENCES public.pessoas_colaboradores (id),
  rhid_person_id bigint NOT NULL,
  batido_em timestamptz NOT NULL,
  tipo text NOT NULL CHECK (tipo IN (
    'entrada', 'saida_intervalo', 'volta_intervalo', 'saida', 'ignorar'
  )),
  fonte text NOT NULL CHECK (fonte IN ('afd', 'apuracao')),
  device_id bigint,
  nsr bigint,
  raw_classification text,
  UNIQUE (rhid_person_id, batido_em)
);

CREATE UNIQUE INDEX IF NOT EXISTS pessoas_ponto_batidas_device_nsr_uidx
  ON public.pessoas_ponto_batidas (device_id, nsr)
  WHERE nsr IS NOT NULL;

CREATE INDEX IF NOT EXISTS pessoas_ponto_batidas_colab_em_idx
  ON public.pessoas_ponto_batidas (colaborador_id, batido_em);

CREATE TABLE IF NOT EXISTS public.pessoas_ponto_presenca_atual (
  colaborador_id uuid PRIMARY KEY REFERENCES public.pessoas_colaboradores (id) ON DELETE CASCADE,
  rhid_person_id bigint NOT NULL,
  status text NOT NULL CHECK (status IN ('sem_entrada', 'presente', 'intervalo', 'saiu')),
  setor_id uuid REFERENCES public.pessoas_setores (id),
  desde timestamptz,
  recomputado_em timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pessoas_ponto_sync_estado (
  id text PRIMARY KEY,
  ultimo_cadastro_em timestamptz,
  ultimo_batidas_em timestamptz,
  ultimo_erro text,
  pessoas_vinculadas integer,
  batidas_gravadas integer,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.pessoas_ponto_sync_estado (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.pessoas_rhid_pessoas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pessoas_rhid_departamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pessoas_ponto_batidas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pessoas_ponto_presenca_atual ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pessoas_ponto_sync_estado ENABLE ROW LEVEL SECURITY;

CREATE POLICY pessoas_rhid_pessoas_select ON public.pessoas_rhid_pessoas
  FOR SELECT TO authenticated
  USING ((SELECT auth_tem_modulo('interno_pessoas', 'ler')));

CREATE POLICY pessoas_rhid_departamentos_select ON public.pessoas_rhid_departamentos
  FOR SELECT TO authenticated
  USING ((SELECT auth_tem_modulo('interno_pessoas', 'ler')));

CREATE POLICY pessoas_rhid_departamentos_update ON public.pessoas_rhid_departamentos
  FOR UPDATE TO authenticated
  USING ((SELECT auth_tem_modulo('interno_pessoas', 'editar')))
  WITH CHECK ((SELECT auth_tem_modulo('interno_pessoas', 'editar')));

CREATE POLICY pessoas_ponto_batidas_select ON public.pessoas_ponto_batidas
  FOR SELECT TO authenticated
  USING ((SELECT auth_tem_modulo('interno_pessoas', 'ler')));

CREATE POLICY pessoas_ponto_presenca_select ON public.pessoas_ponto_presenca_atual
  FOR SELECT TO authenticated
  USING ((SELECT auth_tem_modulo('interno_pessoas', 'ler')));

CREATE POLICY pessoas_ponto_sync_select ON public.pessoas_ponto_sync_estado
  FOR SELECT TO authenticated
  USING ((SELECT auth_tem_modulo('interno_pessoas', 'ler')));
