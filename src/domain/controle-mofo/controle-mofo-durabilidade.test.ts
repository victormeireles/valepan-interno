import { describe, expect, it } from 'vitest';
import { ControleMofoDurabilidade } from './controle-mofo-durabilidade';

const regra = new ControleMofoDurabilidade();

describe('ControleMofoDurabilidade', () => {
  it('durabilidade só existe quando mofou', () => {
    expect(regra.durabilidade('mofou', '2026-11-13', '2026-11-30')).toBe(17);
    expect(regra.durabilidade('em_observacao', '2026-11-13', null)).toBeNull();
    expect(regra.durabilidade('encerrado', '2026-11-13', null)).toBeNull();
  });

  it('idade conta da produção até hoje', () => {
    expect(regra.idade('2026-11-13', '2026-12-02')).toBe(19);
  });

  it('recusa produção futura e mofo antes da produção ou no futuro', () => {
    expect(regra.validarProducao('2026-12-03', '2026-12-02')).toBe('Data inválida');
    expect(regra.validarProducao('2026-12-02', '2026-12-02')).toBeNull();
    expect(regra.validarMofo('2026-11-12', '2026-11-13', '2026-12-02')).toBe('Data inválida');
    expect(regra.validarMofo('2026-12-03', '2026-11-13', '2026-12-02')).toBe('Data inválida');
    expect(regra.validarMofo('2026-11-30', '2026-11-13', '2026-12-02')).toBeNull();
  });

  it('recusa datas inexistentes e aceita dia bissexto válido', () => {
    expect(regra.validarProducao('2026-02-30', '2026-12-02')).toBe('Data inválida');
    expect(regra.validarMofo('2026-02-30', '2026-02-01', '2026-12-02')).toBe('Data inválida');
    expect(regra.validarProducao('2026-02-29', '2026-12-02')).toBe('Data inválida');
    expect(regra.validarProducao('2026-04-31', '2026-12-02')).toBe('Data inválida');
    expect(regra.validarProducao('2024-02-29', '2024-12-31')).toBeNull();
    expect(regra.validarMofo('2024-02-29', '2024-02-01', '2024-12-31')).toBeNull();
  });

  it('recusa foto acima de 4 MB', () => {
    expect(regra.validarFoto(4 * 1024 * 1024)).toBeNull();
    expect(regra.validarFoto(4 * 1024 * 1024 + 1)).toBe(
      'Foto muito grande. Máximo de 4 MB.',
    );
  });
});
