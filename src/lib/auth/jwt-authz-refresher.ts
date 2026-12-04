import type { JWT } from 'next-auth/jwt';
import { AuthzRefreshPolicy } from '@/lib/auth/authz-refresh-policy';
import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { UsuarioAuthzEdgeLoader } from '@/lib/auth/usuario-authz-edge-loader';

export type AuthzTokenRefresh = {
  token: JWT;
  changed: boolean;
};

type AuthzLoader = {
  load(usuarioId: string): Promise<UsuarioAuthzSnapshot | null>;
};

export class JwtAuthzRefresher {
  constructor(
    private readonly loader: AuthzLoader = new UsuarioAuthzEdgeLoader(),
    private readonly policy = new AuthzRefreshPolicy(),
    private readonly now: () => number = Date.now,
  ) {}

  async refresh(token: JWT): Promise<AuthzTokenRefresh> {
    if (!token.sub || !this.policy.isStale(token.authzEm, this.now())) {
      return { token, changed: false };
    }

    const snap = await this.loader.load(token.sub);
    if (!snap) return { token, changed: false };

    return {
      changed: true,
      token: {
        ...token,
        isSystemOwner: snap.isSystemOwner,
        modulosEfetivos: snap.modulosEfetivos,
        authzEm: this.now(),
      },
    };
  }
}
