-- Suspensão com número de dias: os dias seguintes são gravados como falta "suspensao"
-- ligados à falta que gerou a medida.
-- origem diz quem criou a linha: pessoa (manual), ponto (automática) ou suspensao (gerada pela medida).

ALTER TABLE public.pessoas_faltas
  ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS suspensao_dias smallint NULL,
  ADD COLUMN IF NOT EXISTS suspensao_inicio date NULL,
  ADD COLUMN IF NOT EXISTS suspensao_origem_id uuid NULL REFERENCES public.pessoas_faltas(id);

ALTER TABLE public.pessoas_faltas
  DROP CONSTRAINT IF EXISTS pessoas_faltas_origem_check,
  DROP CONSTRAINT IF EXISTS pessoas_faltas_suspensao_dias_check;

ALTER TABLE public.pessoas_faltas
  ADD CONSTRAINT pessoas_faltas_origem_check
    CHECK (origem IN ('manual', 'ponto', 'suspensao')),
  ADD CONSTRAINT pessoas_faltas_suspensao_dias_check
    CHECK (
      (suspensao_dias IS NULL AND suspensao_inicio IS NULL)
      OR (suspensao_dias BETWEEN 1 AND 30 AND suspensao_inicio IS NOT NULL)
    );

CREATE INDEX IF NOT EXISTS pessoas_faltas_suspensao_origem_idx
  ON public.pessoas_faltas (suspensao_origem_id)
  WHERE suspensao_origem_id IS NOT NULL;
