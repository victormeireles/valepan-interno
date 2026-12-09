ALTER TABLE public.controle_mofo_pacotes
  ADD COLUMN nao_conformidade_tipo text,
  ADD COLUMN mofo_local text;

ALTER TABLE public.controle_mofo_pacotes
  ADD CONSTRAINT controle_mofo_pacotes_nao_conformidade_tipo_check
  CHECK (
    nao_conformidade_tipo IS NULL
    OR nao_conformidade_tipo IN ('mofo', 'aspecto_visual', 'outro')
  );

ALTER TABLE public.controle_mofo_pacotes
  ADD CONSTRAINT controle_mofo_pacotes_mofo_local_check
  CHECK (
    mofo_local IS NULL
    OR (
      nao_conformidade_tipo = 'mofo'
      AND mofo_local IN ('em_cima', 'lateral', 'embaixo', 'dentro')
    )
  );

UPDATE public.controle_mofo_pacotes
SET nao_conformidade_tipo = 'mofo'
WHERE situacao = 'mofou'
  AND nao_conformidade_tipo IS NULL;

ALTER TABLE public.controle_mofo_pacotes
  ADD CONSTRAINT controle_mofo_pacotes_nao_conformidade_situacao_check
  CHECK (
    (
      situacao = 'mofou'
      AND nao_conformidade_tipo IS NOT NULL
    )
    OR (
      situacao <> 'mofou'
      AND nao_conformidade_tipo IS NULL
      AND mofo_local IS NULL
    )
  );

UPDATE public.modulos
SET
  rotulo = 'Produção · Controle de lotes',
  rotulo_curto = 'Lotes',
  ajuda = 'Ler abre a fila e o histórico. Editar lança, confere, registra não conformidade e encerra. Administrar vale como ler e editar. O clima e os cortes ficam em Configurações, na Operação.'
WHERE id = 'interno_controle_mofo';
