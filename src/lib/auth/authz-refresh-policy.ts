export const AUTHZ_REFRESH_INTERVAL_MS = 60_000;

export class AuthzRefreshPolicy {
  isStale(authzEm: number | undefined, now = Date.now()): boolean {
    if (typeof authzEm !== 'number' || !Number.isFinite(authzEm)) return true;
    return now - authzEm >= AUTHZ_REFRESH_INTERVAL_MS;
  }
}
