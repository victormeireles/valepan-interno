import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken, type JWT } from 'next-auth/jwt';
import {
  getAuthSecret,
  getAuthTokenCookieName,
} from '@/lib/auth/auth-secret';
import { AuthDevBypass } from '@/lib/auth/dev-bypass';
import { InternoAccessManager } from '@/lib/auth/interno-access-manager';
import {
  InternoMiddlewareGuard,
  type InternoMiddlewareDecision,
} from '@/lib/auth/interno-middleware-guard';
import { InternoRouteAccessMap } from '@/lib/auth/interno-route-access-map';
import { JwtAuthzRefresher } from '@/lib/auth/jwt-authz-refresher';
import { RequestAuthzHeader } from '@/lib/auth/request-authz-header';
import { SessionTokenCookieWriter } from '@/lib/auth/session-token-cookie-writer';
import { UsuarioSessionStatusLoader } from '@/lib/auth/usuario-session-status-loader';
import type { InternoAuthLifecycleStatus } from '@/lib/auth/interno-auth-lifecycle-types';

const guard = new InternoMiddlewareGuard(
  new InternoRouteAccessMap(),
  new InternoAccessManager(),
);
const sessionStatusLoader = new UsuarioSessionStatusLoader();
const authzRefresher = new JwtAuthzRefresher();
const authzHeader = new RequestAuthzHeader();
const cookieWriter = new SessionTokenCookieWriter();

const AUTH_COOKIE_NAMES = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
  'next-auth.session-token',
  '__Secure-next-auth.session-token',
];

type RequestAuth = {
  token: JWT | null;
  changed: boolean;
  usuarioStatus?: InternoAuthLifecycleStatus;
  cookieName: string;
  secure: boolean;
};

function clearAuthCookies(response: NextResponse): void {
  for (const name of AUTH_COOKIE_NAMES) {
    response.cookies.delete(name);
  }
}

function decisionClearsSession(decision: InternoMiddlewareDecision): boolean {
  if (decision === 'allow' || 'json' in decision) return false;
  return Boolean(
    decision.clearSession ||
      decision.redirect.includes('error=SemPermissao') ||
      decision.redirect.includes('error=UserInactive'),
  );
}

function forwardWithoutClientAuthz(req: NextRequest): NextResponse {
  const headers = new Headers(req.headers);
  authzHeader.clear(headers);
  return NextResponse.next({ request: { headers } });
}

async function loadRequestAuth(req: NextRequest): Promise<RequestAuth> {
  const secure = req.nextUrl.protocol === 'https:';
  const cookieName = getAuthTokenCookieName(req.nextUrl.protocol);
  const current = await getToken({
    req,
    secret: getAuthSecret(),
    cookieName,
    salt: cookieName,
    secureCookie: secure,
  });
  const [usuarioStatus, refreshed] = await Promise.all([
    current?.sub ? sessionStatusLoader.load(current.sub) : Promise.resolve(undefined),
    current?.sub ? authzRefresher.refresh(current) : Promise.resolve(null),
  ]);

  return {
    token: refreshed?.token ?? current,
    changed: refreshed?.changed ?? false,
    usuarioStatus,
    cookieName,
    secure,
  };
}

function continueRequest(
  req: NextRequest,
  decision: InternoMiddlewareDecision,
  token: JWT | null,
): NextResponse {
  if (decision === 'allow') {
    const headers = new Headers(req.headers);
    authzHeader.clear(headers);
    if (token?.sub) authzHeader.write(headers, token);
    return NextResponse.next({ request: { headers } });
  }

  if ('json' in decision) {
    return NextResponse.json(decision.json, { status: decision.status });
  }

  const response = NextResponse.redirect(new URL(decision.redirect, req.url));
  if (decisionClearsSession(decision)) clearAuthCookies(response);
  return response;
}

export async function middleware(req: NextRequest) {
  if (AuthDevBypass.isEnabled()) {
    AuthDevBypass.logOnce();
    return forwardWithoutClientAuthz(req);
  }

  const context = await loadRequestAuth(req);
  const decision = guard.decide({
    pathname: req.nextUrl.pathname,
    search: req.nextUrl.search,
    token: context.token,
    method: req.method,
    usuarioStatus: context.usuarioStatus,
  });
  const response = continueRequest(req, decision, context.token);

  if (context.changed && context.token && !decisionClearsSession(decision)) {
    await cookieWriter.write(response, context.token, {
      cookieName: context.cookieName,
      secure: context.secure,
      secret: getAuthSecret(),
    });
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
