-- A partir de 01/12/2026 a fábrica não trabalha sábado.
-- Tira o horário de sábado de todos os turnos, em todos os setores.

UPDATE public.pessoas_turno_dias
SET inicio = NULL,
    fim = NULL,
    termina_dia_seguinte = false,
    situacao = 'nao_trabalha',
    updated_at = now()
WHERE dia = 6
  AND (
    situacao IS DISTINCT FROM 'nao_trabalha'
    OR inicio IS NOT NULL
    OR fim IS NOT NULL
    OR termina_dia_seguinte
  );
