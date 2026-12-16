export type RhidEnv = {
  baseUrl: string;
  email: string;
  password: string;
};

export class RhidEnvLoader {
  ler(env: NodeJS.ProcessEnv = process.env): RhidEnv {
    const email = env.CONTROL_ID_EMAIL?.trim() ?? '';
    const password = env.CONTROL_ID_PASSWORD?.trim() ?? '';
    if (!email || !password) {
      throw new Error('Defina CONTROL_ID_EMAIL e CONTROL_ID_PASSWORD.');
    }
    const base = (env.RHID_BASE_URL ?? 'https://www.rhid.com.br/v2/api.svc').replace(/\/$/, '');
    return { baseUrl: base, email, password };
  }
}
