import { describe, expect, it, vi } from 'vitest';
import { UsuarioAuthzEdgeLoader } from './usuario-authz-edge-loader';

describe('UsuarioAuthzEdgeLoader', () => {
  it('lê perfis e módulos numa consulta', async () => {
    const fetchImpl = vi.fn(async () =>
      Response.json([
        {
          ativo: true,
          is_system_owner: false,
          usuario_papeis: [{ papel: 'interno' }],
          usuario_perfis: [
            {
              perfil: {
                ativo: true,
                perfil_modulos: [{ modulo: 'interno_controle_mofo', nivel: 'administrar' }],
              },
            },
          ],
        },
      ]),
    );
    const loader = new UsuarioAuthzEdgeLoader({
      supabaseUrl: 'https://supabase.test',
      serviceRole: 'role',
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(loader.load('user-1')).resolves.toMatchObject({
      modulosEfetivos: { interno_controle_mofo: 'administrar' },
    });
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringMatching(/user-1.*usuario_papeis/),
      expect.any(Object),
    );
  });

  it('devolve nulo se a consulta falhar', async () => {
    const loader = new UsuarioAuthzEdgeLoader({
      supabaseUrl: 'https://supabase.test',
      serviceRole: 'role',
      fetchImpl: vi.fn(async () => new Response(null, { status: 500 })) as never,
    });
    await expect(loader.load('user-1')).resolves.toBeNull();
  });
});
