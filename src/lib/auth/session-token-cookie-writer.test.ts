import { describe, expect, it } from 'vitest';
import { remainingSessionMaxAge } from './session-token-cookie-writer';

describe('remainingSessionMaxAge', () => {
  it('preserva o tempo que falta no token', () => {
    expect(remainingSessionMaxAge(1_000_500, 1_000_000)).toBe(500);
  });

  it('usa 30 dias quando o token não tem expiração', () => {
    expect(remainingSessionMaxAge(undefined, 0)).toBe(60 * 60 * 24 * 30);
  });
});
