import { describe, expect, it, vi } from 'vitest';
import { RhidAuthClient } from './rhid-auth-client';

describe('RhidAuthClient', () => {
  it('faz login e reutiliza o accessToken', async () => {
    const fetchImpl = vi.fn(async (...[url]: Parameters<typeof fetch>) => {
      const alvo = String(url);
      if (alvo.endsWith('/login')) {
        return new Response(JSON.stringify({ accessToken: 'tok-1' }), { status: 200 });
      }
      return new Response(JSON.stringify({ records: [], totalRecords: 0 }), { status: 200 });
    });
    const client = new RhidAuthClient(
      { baseUrl: 'https://rhid.test/v2/api.svc', email: 'a@b.c', password: 'x' },
      fetchImpl as unknown as typeof fetch,
    );
    await client.getJson('/person?start=0&length=1');
    await client.getJson('/person?start=0&length=1');
    const logins = fetchImpl.mock.calls.filter((call) => String(call[0]).endsWith('/login'));
    expect(logins).toHaveLength(1);
    const pessoa = fetchImpl.mock.calls.find((call) => String(call[0]).includes('/person'));
    const headers = new Headers(pessoa?.[1]?.headers);
    expect(headers.get('Authorization')).toBe('Bearer tok-1');
  });
});
