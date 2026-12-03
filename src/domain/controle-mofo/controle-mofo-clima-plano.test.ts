import { describe, expect, it } from 'vitest';
import { CORTES_INICIAIS } from './controle-mofo-clima-rotulo';
import { ControleMofoClimaPlano, type LeituraClima } from './controle-mofo-clima-plano';

const plano = new ControleMofoClimaPlano();

function leitura(parcial: Partial<LeituraClima> & Pick<LeituraClima, 'data'>): LeituraClima {
  return {
    url: 'https://www.tempo10.com/v1/past-weather?day=1&month=12',
    tempMin: 20,
    tempMax: 28,
    chuvaMm: 13.8,
    falhou: false,
    ...parcial,
  };
}

describe('ControleMofoClimaPlano', () => {
  it('grava buraco, ignora hoje e não reescreve dia preenchido', () => {
    const resultado = plano.montar(
      '2026-12-02',
      [{ data: '2026-12-01', preenchido: true }],
      [
        leitura({ data: '2026-11-02' }),
        leitura({ data: '2026-12-01', tempMax: 40, chuvaMm: 90 }),
        leitura({ data: '2026-12-02' }),
      ],
      CORTES_INICIAIS,
    );
    expect(resultado.gravar.map((dia) => dia.data)).toEqual(['2026-11-02']);
    expect(resultado.gravar[0]?.rotulo).toEqual({ chuvaRotulo: 'moderada', calorForte: false });
  });

  it('número ausente é buraco e não entra no e-mail', () => {
    const resultado = plano.montar(
      '2026-12-02',
      [],
      [leitura({ data: '2026-12-01', tempMin: null, tempMax: null, chuvaMm: null })],
      CORTES_INICIAIS,
    );
    expect(resultado.buracos).toEqual(['2026-12-01']);
    expect(resultado.falhasUrl).toEqual([]);
  });

  it('consulta quebrada guarda a URL testada', () => {
    const url = 'https://www.tempo10.com/v1/past-weather?day=1&month=12';
    const resultado = plano.montar(
      '2026-12-02',
      [],
      [leitura({ data: '2026-12-01', url, falhou: true, tempMin: null, tempMax: null, chuvaMm: null })],
      CORTES_INICIAIS,
    );
    expect(resultado.falhasUrl).toEqual([url]);
  });
});
