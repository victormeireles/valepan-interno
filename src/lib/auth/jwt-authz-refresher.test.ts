import { describe, expect, it, vi } from 'vitest';
import type { JWT } from 'next-auth/jwt';
import { AUTHZ_REFRESH_INTERVAL_MS } from './authz-refresh-policy';
import { JwtAuthzRefresher } from './jwt-authz-refresher';

describe('JwtAuthzRefresher', () => {
  const now = 1_700_000_000_000;

  it('não consulta o banco com a cópia ainda válida', async () => {
    const load = vi.fn();
    const refresher = new JwtAuthzRefresher({ load }, undefined, () => now);
    const token = tokenCom(now - 1_000);

    await expect(refresher.refresh(token)).resolves.toEqual({ token, changed: false });
    expect(load).not.toHaveBeenCalled();
  });

  it('grava os módulos novos quando a cópia venceu', async () => {
    const load = vi.fn(async () => ({
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: { interno_controle_mofo: 'administrar' as const },
    }));
    const refresher = new JwtAuthzRefresher({ load }, undefined, () => now);
    const result = await refresher.refresh(tokenCom(now - AUTHZ_REFRESH_INTERVAL_MS));

    expect(result.changed).toBe(true);
    expect(result.token.modulosEfetivos).toEqual({
      interno_controle_mofo: 'administrar',
    });
    expect(result.token.authzEm).toBe(now);
  });

  it('mantém a lista anterior se a consulta falhar', async () => {
    const load = vi.fn(async () => null);
    const refresher = new JwtAuthzRefresher({ load }, undefined, () => now);
    const token = tokenCom(undefined);

    await expect(refresher.refresh(token)).resolves.toEqual({ token, changed: false });
  });
});

function tokenCom(authzEm: number | undefined): JWT {
  return {
    sub: 'user-1',
    isSystemOwner: false,
    modulosEfetivos: { interno_ordens: 'ler' },
    authzEm,
  };
}
