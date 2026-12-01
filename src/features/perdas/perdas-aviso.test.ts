import { describe, expect, it } from 'vitest';
import { avisoAposRecarregar } from './perdas-aviso';

describe('avisoAposRecarregar', () => {
  it('mantém a mensagem quando a lista atualizou', () => {
    expect(avisoAposRecarregar('Perda registrada.', true)).toBe('Perda registrada.');
  });

  it('acrescenta o alerta quando a lista não atualizou', () => {
    expect(avisoAposRecarregar('Perda registrada.', false)).toBe(
      'Perda registrada. A lista não atualizou.',
    );
  });
});
