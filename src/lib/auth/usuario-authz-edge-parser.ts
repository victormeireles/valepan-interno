import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { isNivelModulo } from '@/lib/auth/interno-modulos-catalog';
import {
  PerfilModulosResolver,
  type PerfilModuloRow,
} from '@/lib/auth/perfil-modulos-resolver';

type PerfilJson = {
  ativo?: unknown;
  perfil_modulos?: Array<{ modulo?: unknown; nivel?: unknown }> | null;
};

type UsuarioAuthzJson = {
  ativo?: unknown;
  is_system_owner?: unknown;
  usuario_papeis?: Array<{ papel?: unknown }> | null;
  usuario_perfis?: Array<{ perfil?: PerfilJson | PerfilJson[] | null }> | null;
};

export class UsuarioAuthzEdgeParser {
  private readonly resolver = new PerfilModulosResolver();

  parse(value: unknown): UsuarioAuthzSnapshot | null {
    if (!isUsuario(value) || value.ativo !== true) return null;

    const identidades = this.papeis(value);
    const isSystemOwner = value.is_system_owner === true;
    if (!isSystemOwner && !identidades.includes('interno')) {
      return { isSystemOwner, identidades, modulosEfetivos: {} };
    }

    return {
      isSystemOwner,
      identidades,
      modulosEfetivos: this.resolver.resolve(this.modulos(value)),
    };
  }

  private papeis(row: UsuarioAuthzJson): string[] {
    return (row.usuario_papeis ?? [])
      .map((item) => item.papel)
      .filter((papel): papel is string => typeof papel === 'string');
  }

  private modulos(row: UsuarioAuthzJson): PerfilModuloRow[] {
    const rows: PerfilModuloRow[] = [];
    for (const vinculo of row.usuario_perfis ?? []) {
      const perfil = this.perfilAtivo(vinculo.perfil);
      if (!perfil) continue;
      rows.push(...this.modulosDoPerfil(perfil));
    }
    return rows;
  }

  private perfilAtivo(perfil: PerfilJson | PerfilJson[] | null | undefined): PerfilJson | null {
    const unico = Array.isArray(perfil) ? perfil[0] : perfil;
    if (!unico || unico.ativo !== true) return null;
    return unico;
  }

  private modulosDoPerfil(perfil: PerfilJson): PerfilModuloRow[] {
    const rows: PerfilModuloRow[] = [];
    for (const modulo of perfil.perfil_modulos ?? []) {
      if (typeof modulo.modulo !== 'string' || typeof modulo.nivel !== 'string') continue;
      if (!isNivelModulo(modulo.nivel)) continue;
      rows.push({ modulo: modulo.modulo, nivel: modulo.nivel });
    }
    return rows;
  }
}

function isUsuario(value: unknown): value is UsuarioAuthzJson {
  return Boolean(value) && typeof value === 'object';
}
