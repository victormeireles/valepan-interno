import { describe, expect, it } from 'vitest';
import { AUTHZ_REFRESH_INTERVAL_MS, AuthzRefreshPolicy } from './authz-refresh-policy';

describe('AuthzRefreshPolicy', () => {
  const policy = new AuthzRefreshPolicy();
  const now = 1_700_000_000_000;

  it('trata token sem marca como vencido', () => {
    expect(policy.isStale(undefined, now)).toBe(true);
  });

  it('mantém a cópia dentro do minuto', () => {
    expect(policy.isStale(now - AUTHZ_REFRESH_INTERVAL_MS + 1, now)).toBe(false);
  });

  it('vence no minuto completo', () => {
    expect(policy.isStale(now - AUTHZ_REFRESH_INTERVAL_MS, now)).toBe(true);
  });
});
