-- Corretiva pode ser aberta como higienização.

ALTER TABLE public.manutencao_ordens
  DROP CONSTRAINT manutencao_ordens_tipo_campos;

ALTER TABLE public.manutencao_ordens
  ADD CONSTRAINT manutencao_ordens_tipo_campos CHECK (
    (
      tipo = 'corretiva'
      AND urgencia IS NOT NULL
      AND urgencia IN (
        'maquina_parou',
        'trabalhando_com_problema',
        'oferecendo_risco',
        'contaminacao'
      )
      AND tipo_problema IS NOT NULL
      AND tipo_problema IN ('eletrico', 'mecanico', 'ajuste_parametro', 'higienizacao')
    )
    OR (
      tipo = 'preventiva'
      AND urgencia IS NULL
      AND tipo_problema IS NULL
    )
  );
