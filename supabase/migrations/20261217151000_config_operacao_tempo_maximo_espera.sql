-- Tempo máximo de espera entre etapas, usado no gargalo dos painéis de forno e embalagem.
-- Passado esse tempo, o lote deixa de contar como "esperando" (lançamento esquecido).

ALTER TABLE public.config_operacao
  ADD COLUMN IF NOT EXISTS tempo_maximo_sem_assar_horas integer NOT NULL DEFAULT 8,
  ADD COLUMN IF NOT EXISTS tempo_maximo_sem_embalar_horas integer NOT NULL DEFAULT 16;

ALTER TABLE public.config_operacao
  DROP CONSTRAINT IF EXISTS config_operacao_sem_assar_horas_chk,
  DROP CONSTRAINT IF EXISTS config_operacao_sem_embalar_horas_chk;

ALTER TABLE public.config_operacao
  ADD CONSTRAINT config_operacao_sem_assar_horas_chk
    CHECK (tempo_maximo_sem_assar_horas > 0),
  ADD CONSTRAINT config_operacao_sem_embalar_horas_chk
    CHECK (tempo_maximo_sem_embalar_horas > 0);

COMMENT ON COLUMN public.config_operacao.tempo_maximo_sem_assar_horas IS
  'Horas após a fermentação em que a lata ainda conta como esperando o forno.';
COMMENT ON COLUMN public.config_operacao.tempo_maximo_sem_embalar_horas IS
  'Horas após o forno em que a lata ainda conta como esperando a embalagem.';
