import { headers } from 'next/headers';
import type { Session } from 'next-auth';
import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { RequestAuthzHeader, REQUEST_AUTHZ_HEADER } from '@/lib/auth/request-authz-header';

const header = new RequestAuthzHeader();

export async function sessionToAuthzSnapshot(
  session: Session,
): Promise<UsuarioAuthzSnapshot> {
  const overlay = await readRequestAuthz();
  if (overlay) return overlay;

  return {
    isSystemOwner: Boolean(session.user.isSystemOwner),
    identidades: ['interno'],
    modulosEfetivos: session.user.modulosEfetivos ?? {},
  };
}

async function readRequestAuthz(): Promise<UsuarioAuthzSnapshot | null> {
  try {
    const headerStore = await headers();
    return header.read(headerStore.get(REQUEST_AUTHZ_HEADER));
  } catch {
    return null;
  }
}
