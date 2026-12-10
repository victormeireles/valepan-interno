import { describe, expect, it } from 'vitest';
import { Tempo10ClimaFonte } from './tempo10-clima-fonte';

const fonte = new Tempo10ClimaFonte();
const html = 'const authorizationToken = "abc"; const cityId = "1542787";';
const script = 'day="+pageDay+"&month="+pageMonth+"&rv=17";';

describe('Tempo10ClimaFonte', () => {
  it('lê código, cidade e rv da página', () => {
    expect(fonte.credenciais(html, script)).toEqual({
      token: 'abc',
      cityId: '1542787',
      rv: '17',
    });
    expect(fonte.credenciais('<html></html>', '')).toBeNull();
  });

  it('usa 17 quando o script não traz rv', () => {
    expect(fonte.credenciais(html, 'sem versao')?.rv).toBe('17');
  });

  it('ano ausente é buraco e JSON sem yearly falha', () => {
    const url = fonte.urlConsulta('1542787', '17', '2026-12-01');
    expect(url).toBe(
      'https://www.tempo10.com/v1/past-weather?country=brazil&city=resende&city-id=1542787&day=1&month=12&rv=17',
    );
    expect(
      fonte.leitura('2026-12-01', url, 200, {
        yearly: { '2025': { min_temp: 1, max_temp: 2, rain: 0 } },
      }).falhou,
    ).toBe(false);
    expect(
      fonte.leitura('2026-12-01', url, 200, {
        yearly: { '2025': { min_temp: 1, max_temp: 2, rain: 0 } },
      }).tempMin,
    ).toBeNull();
    expect(
      fonte.leitura('2026-12-01', url, 200, {
        yearly: { '2026': { min_temp: 21, max_temp: 28, rain: 13.8 } },
      }),
    ).toMatchObject({
      falhou: false,
      tempMin: 21,
      tempMax: 28,
      chuvaMm: 13.8,
    });
    expect(
      fonte.leitura('2026-12-09', url, 200, {
        yearly: { '2026': { min_temp: '19', max_temp: '29', rain: '5.2' } },
      }),
    ).toMatchObject({
      falhou: false,
      tempMin: 19,
      tempMax: 29,
      chuvaMm: 5.2,
    });
    expect(
      fonte.leitura('2026-12-09', url, 200, {
        yearly: { '2026': { min_temp: '', max_temp: 'quente', rain: '5.2' } },
      }),
    ).toMatchObject({ tempMin: null, tempMax: null, chuvaMm: 5.2, falhou: false });
    expect(fonte.leitura('2026-12-01', url, 200, {}).falhou).toBe(true);
    expect(fonte.leitura('2026-12-01', url, 401, { yearly: {} }).falhou).toBe(true);
  });
});
