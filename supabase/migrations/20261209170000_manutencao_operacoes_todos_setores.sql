CREATE OR REPLACE FUNCTION public.manutencao_setores_do_usuario()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT s.id
  FROM public.pessoas_setores AS s
  WHERE s.tipo = 'operacional'
    AND s.ativo
    AND (
      EXISTS (
        SELECT 1
        FROM public.usuario_perfis AS up
        JOIN public.perfis AS p ON p.id = up.perfil_id
        WHERE up.usuario_id = (SELECT auth.uid())
          AND p.ativo
          AND p.nome = 'Operações'
      )
      OR (s.codigo = 'PRO' AND (SELECT auth_tem_modulo('interno_fermentacao', 'editar')))
      OR (s.codigo = 'FOR' AND (SELECT auth_tem_modulo('interno_forno', 'editar')))
      OR (s.codigo = 'EMB' AND (SELECT auth_tem_modulo('interno_embalagem', 'editar')))
    );
$$;

REVOKE ALL ON FUNCTION public.manutencao_setores_do_usuario() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.manutencao_setores_do_usuario() TO authenticated;

UPDATE public.modulos
SET ajuda = 'Ler vê máquinas e a fila de todos os setores. Editar abre corretiva em qualquer setor e executa a oficina. Administrar cadastra máquina e peça. Administrar vale como ler e editar. Quem edita fermentação, forno ou embalagem solicita corretiva só no setor do mapa (PRO, FOR, EMB). O perfil Operações solicita em todos os setores operacionais.'
WHERE id = 'interno_manutencao';
