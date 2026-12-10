import type { LeituraClima } from './controle-mofo-clima-plano';

const PAGINA = 'https://www.tempo10.com/v1/past-weather';

export class Tempo10ClimaFonte {
  readonly paginaUrl = 'https://www.tempo10.com/south-america/brazil/rio-de-janeiro/resende/past';

  credenciais(html: string, script: string): { token: string; cityId: string; rv: string } | null {
    const token = html.match(/authorizationToken = "([^"]+)"/)?.[1];
    const cityId = html.match(/cityId = "([^"]+)"/)?.[1];
    if (!token || !cityId) return null;
    return { token, cityId, rv: script.match(/rv=(\d+)/)?.[1] ?? '17' };
  }

  urlConsulta(cityId: string, rv: string, data: string): string {
    const month = Number(data.slice(5, 7));
    const day = Number(data.slice(8, 10));
    return `${PAGINA}?country=brazil&city=resende&city-id=${cityId}&day=${day}&month=${month}&rv=${rv}`;
  }

  leitura(data: string, url: string, status: number, json: unknown): LeituraClima {
    const vazio = { data, url, tempMin: null, tempMax: null, chuvaMm: null, falhou: true };
    if (status !== 200 || !json || typeof json !== 'object' || !('yearly' in json)) return vazio;
    const yearly = (json as { yearly?: unknown }).yearly;
    if (!yearly || typeof yearly !== 'object') return vazio;
    const ano = (yearly as Record<string, unknown>)[data.slice(0, 4)];
    if (!ano || typeof ano !== 'object') {
      return { ...vazio, falhou: false };
    }
    const linha = ano as { min_temp?: unknown; max_temp?: unknown; rain?: unknown };
    const tempMin = this.numero(linha.min_temp);
    const tempMax = this.numero(linha.max_temp);
    const chuvaMm = this.numero(linha.rain);
    return { data, url, tempMin, tempMax, chuvaMm, falhou: false };
  }

  private numero(valor: unknown): number | null {
    if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null;
    if (typeof valor !== 'string' || valor.trim() === '') return null;
    const numero = Number(valor.trim());
    return Number.isFinite(numero) ? numero : null;
  }
}
