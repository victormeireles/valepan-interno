# Controle de mofo — job do tempo10

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preencher os buracos de clima em Resende e avisar por e-mail quando o crawler quebrar.

**Architecture:** `Tempo10ClimaFonte` lê a página e o script, sem gravar o código. `ControleMofoClimaJob` pede as leituras, monta o plano puro e grava só buracos. Uma falha de página ou de forma manda um e-mail. A rota de cron exige `CRON_SECRET`.

**Ordem:** depois de `2026-12-02-controle-mofo-registro.md`.

**Tech Stack:** TypeScript, Vitest, Resend, Vercel Cron.

**Spec:** `docs/superpowers/specs/2026-12-02-controle-mofo-design.md`

## Global Constraints

- Página: `https://www.tempo10.com/south-america/brazil/rio-de-janeiro/resende/past`
- Consulta: `https://www.tempo10.com/v1/past-weather` com `country=brazil`, `city=resende`, `city-id`, `day`, `month`, `rv` e cabeçalho `Authority`.
- `rv` sai do script. Se não vier, usar 17. O código não é persistido.
- Ano é a chave de `yearly` do ano da data. Ausente ou não numérico é buraco, sem e-mail.
- JSON sem `yearly`, página sem código, ou HTTP diferente de 200 é falha.
- Um e-mail por rodada. De e para `RESEND_FROM_EMAIL`. Assunto: `Controle de mofo — clima de Resende não atualizou`. Uma URL por linha. Falha do envio não dispara outro.
- `ultima_busca_em` anda quando a página devolveu o código e ao menos uma consulta devolveu `yearly`.
- Cron `0 9 * * *` e `0 14 * * *` em `/api/cron/controle-mofo-clima`.
- Não redesenhar o envio de login. Reusar o cliente Resend.

## File structure

- `src/domain/controle-mofo/tempo10-clima-fonte.ts` — extrai código, cityId, rv e a leitura de um JSON
- `src/lib/services/controle-mofo-clima-email.ts`
- `src/lib/services/controle-mofo-clima-job.ts`
- `src/app/api/cron/controle-mofo-clima/route.ts`
- `vercel.json`

---

### Task 1: Leitura do tempo10

**Files:**
- Create: `src/domain/controle-mofo/tempo10-clima-fonte.ts`
- Test: `src/domain/controle-mofo/tempo10-clima-fonte.test.ts`

**Interfaces:**
- Consumes: `LeituraClima` de `controle-mofo-clima-plano.ts`
- Produces: `Tempo10ClimaFonte.credenciais(html: string, script: string): { token: string; cityId: string; rv: string } | null`, `leitura(data: string, url: string, status: number, json: unknown): LeituraClima`, `urlConsulta(cityId, rv, data): string`

- [ ] **Step 1: Write the failing test**

```ts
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
    expect(fonte.leitura('2026-12-01', url, 200, { yearly: { '2025': { min_temp: 1, max_temp: 2, rain: 0 } } }).falhou).toBe(false);
    expect(fonte.leitura('2026-12-01', url, 200, { yearly: { '2025': { min_temp: 1, max_temp: 2, rain: 0 } } }).tempMin).toBeNull();
    expect(fonte.leitura('2026-12-01', url, 200, { yearly: { '2026': { min_temp: 21, max_temp: 28, rain: 13.8 } } })).toMatchObject({
      falhou: false,
      tempMin: 21,
      tempMax: 28,
      chuvaMm: 13.8,
    });
    expect(fonte.leitura('2026-12-01', url, 200, {}).falhou).toBe(true);
    expect(fonte.leitura('2026-12-01', url, 401, { yearly: {} }).falhou).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/controle-mofo/tempo10-clima-fonte.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

`credenciais` devolve null sem token ou sem cityId. `yearly[ano]` string, ausente ou sem os três números vira leitura com `falhou: false` e números nulos. Status diferente de 200 ou objeto sem `yearly` usa `falhou: true`.

```ts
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
    return typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/controle-mofo/tempo10-clima-fonte.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/controle-mofo/tempo10-clima-fonte.ts src/domain/controle-mofo/tempo10-clima-fonte.test.ts
git commit -m "feat(mofo): lê mínima, máxima e chuva do tempo10."
```

---

### Task 2: E-mail e rota

**Files:**
- Create: `src/lib/services/controle-mofo-clima-email.ts`
- Test: `src/lib/services/controle-mofo-clima-email.test.ts`
- Create: `src/lib/services/controle-mofo-clima-job.ts`
- Create: `src/app/api/cron/controle-mofo-clima/route.ts`
- Modify: `vercel.json`

**Interfaces:**
- Consumes: `ControleMofoClimaPlano`, `Tempo10ClimaFonte`, `Resend`
- Produces: `ControleMofoClimaEmail.enviar(urls: string[]): Promise<void>`. Não lança se a Resend falhar. `ControleMofoClimaJob.executar(agora: Date): Promise<{ gravados: number; email: boolean }>`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it, vi } from 'vitest';
import { ControleMofoClimaEmail } from './controle-mofo-clima-email';

describe('ControleMofoClimaEmail', () => {
  it('manda um e-mail com as URLs e não chama a Resend sem URL', async () => {
    const send = vi.fn().mockResolvedValue({ data: { id: '1' } });
    const email = new ControleMofoClimaEmail({
      from: 'victor@valepan.com',
      send,
    });
    await email.enviar([]);
    expect(send).not.toHaveBeenCalled();
    await email.enviar(['https://www.tempo10.com/south-america/brazil/rio-de-janeiro/resende/past']);
    expect(send).toHaveBeenCalledWith({
      from: 'victor@valepan.com',
      to: 'victor@valepan.com',
      subject: 'Controle de mofo — clima de Resende não atualizou',
      text: 'O crawler do clima falhou. A URL testada não funcionou:\nhttps://www.tempo10.com/south-america/brazil/rio-de-janeiro/resende/past',
    });
  });

  it('não propaga falha de envio', async () => {
    const email = new ControleMofoClimaEmail({
      from: 'victor@valepan.com',
      send: vi.fn().mockRejectedValue(new Error('rede')),
    });
    await expect(email.enviar(['https://www.tempo10.com/x'])).resolves.toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/services/controle-mofo-clima-email.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write the email, the job and the route**

`ControleMofoClimaEmail` usa o `from` injetado. Em produção, `from` é `process.env.RESEND_FROM_EMAIL` e `send` chama `resend.emails.send`. Sem `from`, `enviar` retorna sem chamar.

`ControleMofoClimaJob.executar`:

1. Busca a página. Se não for 200, e-mail com a URL da página e para.
2. Acha no HTML o `src` que contém `past` e `.js`, busca o script. Sem credenciais, e-mail com a URL da página e para.
3. Lê cortes, dias preenchidos e chama a consulta só dos buracos da janela, com cabeçalho `Authority: token`.
4. `ControleMofoClimaPlano.montar`. Grava cada item com `origem = 'job'`.
5. Se `falhasUrl` não estiver vazio, um e-mail com essas URLs.
6. Se alguma leitura voltou com `yearly` (falhou false), grava `ultima_busca_em`.

A rota repete o guarda de `src/app/api/cron/processar-recebimentos-omie/route.ts`: sem `CRON_SECRET` ou bearer diferente, 401 `{ error: 'Não autorizado' }`.

Em `vercel.json`, no array `crons`, acrescentar os dois horários na mesma path. Em `functions`, `maxDuration` 60 para essa rota.

- [ ] **Step 4: Run the email test**

Run: `npx vitest run src/lib/services/controle-mofo-clima-email.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/services/controle-mofo-clima-email.ts src/lib/services/controle-mofo-clima-email.test.ts src/lib/services/controle-mofo-clima-job.ts src/app/api/cron/controle-mofo-clima/route.ts vercel.json
git commit -m "feat(mofo): preenche o clima e avisa quando o tempo10 falha."
```
