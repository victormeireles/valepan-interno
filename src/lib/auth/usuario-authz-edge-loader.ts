import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { UsuarioAuthzEdgeParser } from '@/lib/auth/usuario-authz-edge-parser';

const SELECT =
  'ativo,is_system_owner,usuario_papeis(papel),usuario_perfis(perfil:perfis(ativo,perfil_modulos(modulo,nivel)))';
const TIMEOUT_MS = 1_000;

export type UsuarioAuthzEdgeLoaderDeps = {
  supabaseUrl?: string;
  serviceRole?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

export class UsuarioAuthzEdgeLoader {
  private readonly parser = new UsuarioAuthzEdgeParser();

  constructor(private readonly deps: UsuarioAuthzEdgeLoaderDeps = {}) {}

  async load(usuarioId: string): Promise<UsuarioAuthzSnapshot | null> {
    const supabaseUrl = this.deps.supabaseUrl ?? process.env.SUPABASE_URL;
    const serviceRole = this.deps.serviceRole ?? process.env.SERVICE_ROLE;
    if (!supabaseUrl || !serviceRole || !usuarioId) return null;

    try {
      const response = await this.fetchRows(supabaseUrl, serviceRole, usuarioId);
      if (!response.ok) return null;
      const rows = (await response.json()) as unknown;
      if (!Array.isArray(rows)) return null;
      return this.parser.parse(rows[0]);
    } catch {
      return null;
    }
  }

  private fetchRows(supabaseUrl: string, serviceRole: string, usuarioId: string): Promise<Response> {
    const url = `${supabaseUrl}/rest/v1/usuarios?id=eq.${encodeURIComponent(usuarioId)}&select=${encodeURIComponent(SELECT)}&limit=1`;
    const fetchImpl = this.deps.fetchImpl ?? fetch;
    return fetchImpl(url, {
      headers: {
        apikey: serviceRole,
        Authorization: `Bearer ${serviceRole}`,
      },
      signal: AbortSignal.timeout(this.deps.timeoutMs ?? TIMEOUT_MS),
    });
  }
}
