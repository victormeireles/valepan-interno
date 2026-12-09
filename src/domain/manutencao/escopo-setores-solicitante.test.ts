import { describe, expect, it } from 'vitest';
import type { UsuarioAuthzSnapshot } from '@/lib/auth/interno-access-manager';
import { EscopoSetoresSolicitante } from './escopo-setores-solicitante';

function snap(parcial: Partial<UsuarioAuthzSnapshot> = {}): UsuarioAuthzSnapshot {
  return {
    isSystemOwner: false,
    identidades: ['interno'],
    modulosEfetivos: {},
    ...parcial,
  };
}

describe('EscopoSetoresSolicitante', () => {
  const escopo = new EscopoSetoresSolicitante();

  it('oficina abre em qualquer setor, inclusive a fábrica', () => {
    expect(
      escopo.decidir(snap({ modulosEfetivos: { interno_manutencao: 'editar' } }), []),
    ).toEqual({ tipo: 'todos' });
  });

  it('perfil Operações abre em todos os setores operacionais', () => {
    expect(
      escopo.decidir(
        snap({
          modulosEfetivos: {
            interno_fermentacao: 'editar',
            interno_forno: 'editar',
            interno_embalagem: 'editar',
          },
        }),
        ['Operações'],
      ),
    ).toEqual({ tipo: 'operacionais' });
  });

  it('tablet de um setor continua no código do mapa', () => {
    expect(
      escopo.decidir(snap({ modulosEfetivos: { interno_forno: 'editar' } }), [
        'Tablet Forno',
      ]),
    ).toEqual({ tipo: 'codigos', codigos: ['FOR'] });
  });

  it('editar os três setores sem o perfil Operações não abre a fábrica inteira', () => {
    expect(
      escopo.decidir(
        snap({
          modulosEfetivos: {
            interno_fermentacao: 'editar',
            interno_forno: 'editar',
            interno_embalagem: 'editar',
          },
        }),
        ['Tablet Fermentação', 'Tablet Forno', 'Tablet Embalagem'],
      ),
    ).toEqual({ tipo: 'codigos', codigos: ['PRO', 'FOR', 'EMB'] });
  });
});
