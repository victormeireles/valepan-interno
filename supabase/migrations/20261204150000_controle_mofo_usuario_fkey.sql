-- O login do interno grava public.usuarios.id. As FKs antigas
-- rejeitavam o lançamento (controle_mofo_pacotes_criado_por_fkey).

ALTER TABLE public.controle_mofo_pacotes
  DROP CONSTRAINT IF EXISTS controle_mofo_pacotes_criado_por_fkey;

ALTER TABLE public.controle_mofo_pacotes
  ADD CONSTRAINT controle_mofo_pacotes_criado_por_fkey
  FOREIGN KEY (criado_por) REFERENCES public.usuarios(id);

ALTER TABLE public.controle_mofo_olhadas
  DROP CONSTRAINT IF EXISTS controle_mofo_olhadas_usuario_id_fkey;

ALTER TABLE public.controle_mofo_olhadas
  ADD CONSTRAINT controle_mofo_olhadas_usuario_id_fkey
  FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id);

ALTER TABLE public.controle_mofo_clima_dias
  DROP CONSTRAINT IF EXISTS controle_mofo_clima_dias_atualizado_por_fkey;

ALTER TABLE public.controle_mofo_clima_dias
  ADD CONSTRAINT controle_mofo_clima_dias_atualizado_por_fkey
  FOREIGN KEY (atualizado_por) REFERENCES public.usuarios(id);
