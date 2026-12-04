import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import {
  isModuloInterno,
  isNivelModulo,
  type InternoModuloId,
  type NivelModulo,
} from '@/lib/auth/interno-modulos-catalog';

export const REQUEST_AUTHZ_HEADER = 'x-valepan-authz';

type TokenAuthz = {
  isSystemOwner?: boolean;
  modulosEfetivos?: Partial<Record<InternoModuloId, NivelModulo>>;
};

export class RequestAuthzHeader {
  clear(headers: Headers): void {
    headers.delete(REQUEST_AUTHZ_HEADER);
  }

  write(headers: Headers, token: TokenAuthz): void {
    headers.set(
      REQUEST_AUTHZ_HEADER,
      JSON.stringify({
        isSystemOwner: token.isSystemOwner === true,
        modulosEfetivos: sanitizeModulos(token.modulosEfetivos),
      }),
    );
  }

  read(value: string | null): UsuarioAuthzSnapshot | null {
    if (!value) return null;
    try {
      const parsed = JSON.parse(value) as { isSystemOwner?: unknown; modulosEfetivos?: unknown };
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      return {
        isSystemOwner: parsed.isSystemOwner === true,
        identidades: ['interno'],
        modulosEfetivos: sanitizeModulos(parsed.modulosEfetivos),
      };
    } catch {
      return null;
    }
  }
}

function sanitizeModulos(value: unknown): Partial<Record<InternoModuloId, NivelModulo>> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const modulos: Partial<Record<InternoModuloId, NivelModulo>> = {};
  for (const [modulo, nivel] of Object.entries(value)) {
    if (!isModuloInterno(modulo) || typeof nivel !== 'string' || !isNivelModulo(nivel)) continue;
    modulos[modulo] = nivel;
  }
  return modulos;
}
