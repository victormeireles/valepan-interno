import { describe, expect, it } from 'vitest';
import { RequestAuthzHeader } from './request-authz-header';

describe('RequestAuthzHeader', () => {
  const header = new RequestAuthzHeader();

  it('grava e lê só módulos internos válidos', () => {
    const headers = new Headers();
    header.write(headers, {
      isSystemOwner: false,
      modulosEfetivos: { interno_controle_mofo: 'administrar' },
    });

    expect(header.read(headers.get('x-valepan-authz'))).toEqual({
      isSystemOwner: false,
      identidades: ['interno'],
      modulosEfetivos: { interno_controle_mofo: 'administrar' },
    });
  });

  it('descarta módulo de outro aplicativo', () => {
    const snap = header.read(
      JSON.stringify({
        isSystemOwner: false,
        modulosEfetivos: { interno_controle_mofo: 'administrar', pedidos: 'ler' },
      }),
    );
    expect(snap?.modulosEfetivos).toEqual({ interno_controle_mofo: 'administrar' });
  });

  it('ignora json inválido', () => {
    expect(header.read('{')).toBeNull();
    expect(header.read(null)).toBeNull();
  });
});
