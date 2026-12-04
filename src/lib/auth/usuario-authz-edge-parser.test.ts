import { describe, expect, it } from 'vitest';
import { UsuarioAuthzEdgeParser } from './usuario-authz-edge-parser';

describe('UsuarioAuthzEdgeParser', () => {
  const parser = new UsuarioAuthzEdgeParser();

  it('resolve o maior nível dos perfis ativos', () => {
    const snap = parser.parse({
      ativo: true,
      is_system_owner: false,
      usuario_papeis: [{ papel: 'interno' }],
      usuario_perfis: [
        {
          perfil: {
            ativo: true,
            perfil_modulos: [{ modulo: 'interno_controle_mofo', nivel: 'administrar' }],
          },
        },
        {
          perfil: {
            ativo: false,
            perfil_modulos: [{ modulo: 'interno_config', nivel: 'administrar' }],
          },
        },
      ],
    });

    expect(snap).toEqual({
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: { interno_controle_mofo: 'administrar' },
    });
  });

  it('zera módulos sem papel interno', () => {
    const snap = parser.parse({
      ativo: true,
      is_system_owner: false,
      usuario_papeis: [{ papel: 'cliente' }],
      usuario_perfis: [
        {
          perfil: {
            ativo: true,
            perfil_modulos: [{ modulo: 'interno_ordens', nivel: 'ler' }],
          },
        },
      ],
    });

    expect(snap?.modulosEfetivos).toEqual({});
  });

  it('ignora conta inativa', () => {
    expect(parser.parse({ ativo: false, is_system_owner: false })).toBeNull();
  });
});
