import { describe, expect, it } from 'vitest';
import { ControleMofoHoraEmbalagem } from './controle-mofo-hora';

const hora = new ControleMofoHoraEmbalagem();

describe('ControleMofoHoraEmbalagem', () => {
  it('exige hora no lançamento e aceita vazio na edição', () => {
    expect(hora.validar(null, true)).toBe('Informe a hora da embalagem.');
    expect(hora.validar('', false)).toBeNull();
    expect(hora.validar('14:05', true)).toBeNull();
  });

  it('normaliza hh:mm e recusa hora impossível', () => {
    expect(hora.canonico('08:15:00')).toBe('08:15');
    expect(hora.canonico('24:00')).toBeNull();
    expect(hora.validar('14:60', false)).toBe('Hora inválida.');
  });
});
