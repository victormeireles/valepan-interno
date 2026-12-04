import { encode, type JWT } from 'next-auth/jwt';
import type { NextResponse } from 'next/server';

const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export function remainingSessionMaxAge(
  exp: unknown,
  nowSec = Math.floor(Date.now() / 1000),
): number {
  if (typeof exp !== 'number' || !Number.isFinite(exp)) return SESSION_MAX_AGE_SECONDS;
  return Math.max(1, Math.floor(exp - nowSec));
}

export class SessionTokenCookieWriter {
  async write(
    response: NextResponse,
    token: JWT,
    options: { cookieName: string; secure: boolean; secret: string },
  ): Promise<void> {
    const maxAge = remainingSessionMaxAge(token.exp);
    const value = await encode({
      token,
      secret: options.secret,
      salt: options.cookieName,
      maxAge,
    });
    response.cookies.set(options.cookieName, value, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: options.secure,
      maxAge,
    });
  }
}
