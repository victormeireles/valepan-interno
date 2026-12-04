import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from 'next-auth';

const headersMock = vi.fn();

vi.mock('next/headers', () => ({
  headers: () => headersMock(),
}));

import { sessionToAuthzSnapshot } from './session-authz-snapshot';

describe('sessionToAuthzSnapshot', () => {
  beforeEach(() => {
    headersMock.mockReset();
  });

  it('prefere a lista reescrita pelo middleware', async () => {
    headersMock.mockResolvedValue(
      new Headers({
        'x-valepan-authz': JSON.stringify({
          isSystemOwner: false,
          modulosEfetivos: { interno_controle_mofo: 'administrar' },
        }),
      }),
    );

    await expect(sessionToAuthzSnapshot(sessaoVazia())).resolves.toMatchObject({
      modulosEfetivos: { interno_controle_mofo: 'administrar' },
    });
  });

  it('usa a sessão quando não há cabeçalho', async () => {
    headersMock.mockResolvedValue(new Headers());
    await expect(sessionToAuthzSnapshot(sessaoVazia())).resolves.toMatchObject({
      modulosEfetivos: { interno_ordens: 'ler' },
    });
  });
});

function sessaoVazia(): Session {
  return {
    expires: '2099-01-01T00:00:00.000Z',
    user: {
      id: 'user-1',
      isSystemOwner: false,
      modulosEfetivos: { interno_ordens: 'ler' },
    },
  };
}
