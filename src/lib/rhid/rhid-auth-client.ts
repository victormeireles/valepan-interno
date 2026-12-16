import { RhidEnvLoader, type RhidEnv } from './rhid-env';

type FetchLike = typeof fetch;

export class RhidAuthClient {
  private token: string | null = null;

  constructor(
    private readonly env: RhidEnv,
    private readonly fetchImpl: FetchLike = fetch,
  ) {}

  static fromEnv(fetchImpl?: FetchLike): RhidAuthClient {
    return new RhidAuthClient(new RhidEnvLoader().ler(), fetchImpl);
  }

  async getAccessToken(forcar = false): Promise<string> {
    if (this.token && !forcar) return this.token;
    const resposta = await this.fetchImpl(`${this.env.baseUrl}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: this.env.email, password: this.env.password }),
    });
    if (!resposta.ok) throw new Error(`Login RHiD falhou (${resposta.status}).`);
    const json = (await resposta.json()) as { accessToken?: string };
    if (!json.accessToken) throw new Error('Login RHiD não devolveu accessToken.');
    this.token = json.accessToken;
    return this.token;
  }

  async getJson<T>(path: string): Promise<T> {
    const texto = await this.enviar(path, false);
    return JSON.parse(texto) as T;
  }

  async getText(path: string): Promise<string> {
    return this.enviar(path, false);
  }

  private async enviar(path: string, renovado: boolean): Promise<string> {
    const token = await this.getAccessToken(renovado);
    const resposta = await this.fetchImpl(`${this.env.baseUrl}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (resposta.status === 401 && !renovado) return this.enviar(path, true);
    if (!resposta.ok) throw new Error(`RHiD ${path} falhou (${resposta.status}).`);
    return resposta.text();
  }
}
