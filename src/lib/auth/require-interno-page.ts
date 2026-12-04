import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { InternoAccessManager } from '@/lib/auth/interno-access-manager';
import {
  InternoMiddlewareGuard,
  internoMiddlewareRedirectPath,
} from '@/lib/auth/interno-middleware-guard';
import { InternoRouteAccessMap } from '@/lib/auth/interno-route-access-map';
import { sessionToAuthzSnapshot } from '@/lib/auth/session-authz-snapshot';

const guard = new InternoMiddlewareGuard(
  new InternoRouteAccessMap(),
  new InternoAccessManager(),
);

export async function requireInternoPage(pathname: string): Promise<void> {
  const session = await auth();
  const snap = session?.user?.id ? await sessionToAuthzSnapshot(session) : null;
  const token = snap
    ? {
        sub: session?.user?.id,
        isSystemOwner: snap.isSystemOwner,
        modulosEfetivos: snap.modulosEfetivos,
      }
    : null;

  const decision = guard.decide({ pathname, token });
  if (decision !== 'allow') {
    redirect(internoMiddlewareRedirectPath(decision));
  }
}
