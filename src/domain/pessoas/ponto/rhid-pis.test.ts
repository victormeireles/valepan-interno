import { describe, expect, it } from 'vitest';
import { RhidPis } from './rhid-pis';

describe('RhidPis', () => {
  const pis = new RhidPis();

  it('repõe os zeros que o RHiD tira da frente', () => {
    expect(pis.chave(1234567890)).toBe('01234567890');
    expect(pis.chave(123456789)).toBe('00123456789');
  });

  it('dá a mesma chave para o cadastro e para as 12 posições do AFD', () => {
    expect(pis.chave('001234567890')).toBe(pis.chave(1234567890));
    expect(pis.chave('012345678901')).toBe(pis.chave('123.45678.90-1'));
  });

  it('descarta vazio, zero e lixo', () => {
    for (const valor of [null, undefined, '', 0, '00000000000', '123']) expect(pis.chave(valor)).toBeNull();
  });
});
