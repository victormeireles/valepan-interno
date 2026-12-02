# Controle de mofo — domínio

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Classificar a fila do dia útil a partir do calendário de Brasília.

**Architecture:** Classes puras em `src/domain/controle-mofo`. O calendário de Brasília alimenta a fila. Durabilidade, rótulo e o plano da rodada estão em `2026-12-02-controle-mofo-regras.md`.

**Ordem:** este plano, depois `2026-12-02-controle-mofo-regras.md`, `2026-12-02-controle-mofo-tabela.md`, `2026-12-02-controle-mofo-registro.md`, `2026-12-02-controle-mofo-tela.md` e `2026-12-02-controle-mofo-clima.md`.

**Tech Stack:** TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-controle-mofo-design.md`

## Global Constraints

- Dia civil é `America/Sao_Paulo`. Fuso fixo, UTC−3, sem horário de verão.
- Dia útil é segunda a sexta. Feriado no meio da semana conta. Não há calendário de feriado.
- Atraso só existe quando a criação, em Brasília, é anterior ou igual ao dia útil anterior e esse dia não tem olhada.
- Olhada de sábado ou domingo não conta como sexta nem como segunda.
- Olhada no dia corrente vai para conferidos hoje, mesmo que o dia anterior tenha falhado.
- Pacote `mofou` ou `encerrado` não entra na fila.
- Durabilidade só com `mofou`: `data_mofo` menos `data_producao`, em dias corridos. Encerrado não tem.
- Data de produção não futura. Data de mofo não futura e não anterior à produção.
- Foto acima de 4 MB é recusada. 4 MB exatos passa. 4 MB = 4194304 bytes.
- Cortes iniciais: abaixo de 5 mm não conta; de 5 a 25 inclusive é moderada; acima de 25 é forte; máxima ≥ 33 °C é calor forte com ou sem chuva.
- Janela do job: ontem e os 29 dias anteriores. Hoje não entra.
- Dia já preenchido não é reescrito. Ano ou número ausente é buraco, sem URL de falha. Falha de consulta guarda a URL.
- Testes: `npx vitest run <arquivo>`.

## File structure

- `src/domain/controle-mofo/controle-mofo-calendario.ts` — dia, dia útil anterior, janela
- `src/domain/controle-mofo/controle-mofo-fila.ts` — atrasado, hoje, conferido hoje

---

### Task 1: Calendário de Brasília

**Files:**
- Create: `src/domain/controle-mofo/controle-mofo-calendario.ts`
- Test: `src/domain/controle-mofo/controle-mofo-calendario.test.ts`

**Interfaces:**
- Consumes: nada
- Produces: `ControleMofoCalendario.dia(agora: Date): string`, `anteriorUtil(iso: string): string`, `janelaEncerrada(hoje: string): string[]` com 30 datas da mais antiga à mais nova, `isoDia(iso: string, dias: number): string`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { ControleMofoCalendario } from './controle-mofo-calendario';

const cal = new ControleMofoCalendario();

describe('ControleMofoCalendario', () => {
  it('corta o instante no dia de Brasília', () => {
    expect(cal.dia(new Date('2026-12-02T02:30:00Z'))).toBe('2026-12-01');
    expect(cal.dia(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-02');
  });

  it('o dia útil anterior de segunda, sábado e domingo é sexta', () => {
    expect(cal.anteriorUtil('2026-12-07')).toBe('2026-12-04');
    expect(cal.anteriorUtil('2026-12-05')).toBe('2026-12-04');
    expect(cal.anteriorUtil('2026-12-06')).toBe('2026-12-04');
    expect(cal.anteriorUtil('2026-12-04')).toBe('2026-12-03');
  });

  it('a janela tem 30 dias e termina ontem', () => {
    const dias = cal.janelaEncerrada('2026-12-02');
    expect(dias).toHaveLength(30);
    expect(dias[0]).toBe('2026-11-02');
    expect(dias[29]).toBe('2026-12-01');
    expect(dias).not.toContain('2026-12-02');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-calendario.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

`YYYY-MM-DD` é tratado em UTC ao meio-dia para o dia da semana não escorregar. `dia()` formata o instante com `timeZone: 'America/Sao_Paulo'`.

```ts
export class ControleMofoCalendario {
  dia(agora: Date): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(agora);
  }

  isoDia(iso: string, dias: number): string {
    const data = new Date(`${iso}T12:00:00Z`);
    data.setUTCDate(data.getUTCDate() + dias);
    return data.toISOString().slice(0, 10);
  }

  anteriorUtil(iso: string): string {
    let cursor = this.isoDia(iso, -1);
    while (!this.util(cursor)) cursor = this.isoDia(cursor, -1);
    return cursor;
  }

  janelaEncerrada(hoje: string): string[] {
    return Array.from({ length: 30 }, (_, i) => this.isoDia(hoje, i - 30));
  }

  private util(iso: string): boolean {
    const semana = new Date(`${iso}T12:00:00Z`).getUTCDay();
    return semana >= 1 && semana <= 5;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-calendario.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/controle-mofo/controle-mofo-calendario.ts src/domain/controle-mofo/controle-mofo-calendario.test.ts
git commit -m "feat(mofo): calcula o dia útil e a janela de 30 dias."
```

---

### Task 2: Fila

**Files:**
- Create: `src/domain/controle-mofo/controle-mofo-fila.ts`
- Test: `src/domain/controle-mofo/controle-mofo-fila.test.ts`

**Interfaces:**
- Consumes: `ControleMofoCalendario.dia`, `anteriorUtil`
- Produces:

```ts
export type SituacaoPacote = 'em_observacao' | 'mofou' | 'encerrado';
export type TipoOlhada = 'lancamento' | 'conforme' | 'mofo' | 'encerramento';
export interface OlhadaFila { olhadoEm: string; tipo: TipoOlhada }
export interface PacoteFilaEntrada {
  id: string;
  situacao: SituacaoPacote;
  criadoEm: string;
  olhadas: OlhadaFila[];
}
export interface FilaClassificada {
  atrasados: string[];
  hoje: string[];
  conferidosHoje: string[];
}
```

`new ControleMofoFila().classificar(pacotes, agora): FilaClassificada`. Ids na ordem recebida.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { ControleMofoFila, type PacoteFilaEntrada } from './controle-mofo-fila';

const fila = new ControleMofoFila();
const segunda = new Date('2026-12-07T15:00:00Z');

function pacote(parcial: Partial<PacoteFilaEntrada> & Pick<PacoteFilaEntrada, 'id'>): PacoteFilaEntrada {
  return {
    situacao: 'em_observacao',
    criadoEm: '2026-12-04T12:00:00Z',
    olhadas: [],
    ...parcial,
  };
}

describe('ControleMofoFila', () => {
  it('lançamento de hoje sai da fila do dia', () => {
    const agora = new Date('2026-12-02T15:00:00Z');
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        criadoEm: '2026-12-02T14:00:00Z',
        olhadas: [{ olhadoEm: '2026-12-02T14:00:00Z', tipo: 'lancamento' }],
      }),
    ], agora);
    expect(resultado.conferidosHoje).toEqual(['a']);
    expect(resultado.hoje).toEqual([]);
    expect(resultado.atrasados).toEqual([]);
  });

  it('sexta olhada não atrasa a segunda', () => {
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        olhadas: [{ olhadoEm: '2026-12-04T18:00:00Z', tipo: 'conforme' }],
      }),
    ], segunda);
    expect(resultado.hoje).toEqual(['a']);
    expect(resultado.atrasados).toEqual([]);
  });

  it('pular a quarta deixa atrasado na quinta', () => {
    const quinta = new Date('2026-12-03T15:00:00Z');
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        criadoEm: '2026-12-01T12:00:00Z',
        olhadas: [{ olhadoEm: '2026-12-01T18:00:00Z', tipo: 'conforme' }],
      }),
    ], quinta);
    expect(resultado.atrasados).toEqual(['a']);
  });

  it('conforme no sábado não dispensa a segunda', () => {
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        olhadas: [{ olhadoEm: '2026-12-05T18:00:00Z', tipo: 'conforme' }],
      }),
    ], segunda);
    expect(resultado.atrasados).toEqual(['a']);
  });

  it('mofo e encerramento ficam fora da fila', () => {
    const resultado = fila.classificar([
      pacote({ id: 'm', situacao: 'mofou' }),
      pacote({ id: 'e', situacao: 'encerrado' }),
    ], segunda);
    expect(resultado).toEqual({ atrasados: [], hoje: [], conferidosHoje: [] });
  });

  it('olhada de hoje vai para conferidos mesmo com atraso', () => {
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        olhadas: [{ olhadoEm: '2026-12-07T18:00:00Z', tipo: 'conforme' }],
      }),
    ], segunda);
    expect(resultado.conferidosHoje).toEqual(['a']);
    expect(resultado.atrasados).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-fila.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

Uma olhada conta no dia de Brasília de `olhadoEm`. Criação usa o mesmo corte. Pacote criado depois do dia útil anterior não está atrasado.

```ts
import { ControleMofoCalendario } from './controle-mofo-calendario';

export type SituacaoPacote = 'em_observacao' | 'mofou' | 'encerrado';
export type TipoOlhada = 'lancamento' | 'conforme' | 'mofo' | 'encerramento';
export interface OlhadaFila { olhadoEm: string; tipo: TipoOlhada }
export interface PacoteFilaEntrada {
  id: string;
  situacao: SituacaoPacote;
  criadoEm: string;
  olhadas: OlhadaFila[];
}
export interface FilaClassificada {
  atrasados: string[];
  hoje: string[];
  conferidosHoje: string[];
}

export class ControleMofoFila {
  constructor(private readonly calendario = new ControleMofoCalendario()) {}

  classificar(pacotes: PacoteFilaEntrada[], agora: Date): FilaClassificada {
    const hoje = this.calendario.dia(agora);
    const anterior = this.calendario.anteriorUtil(hoje);
    const resultado: FilaClassificada = { atrasados: [], hoje: [], conferidosHoje: [] };
    for (const pacote of pacotes) {
      if (pacote.situacao !== 'em_observacao') continue;
      const dias = new Set(pacote.olhadas.map((olhada) => this.calendario.dia(new Date(olhada.olhadoEm))));
      if (dias.has(hoje)) {
        resultado.conferidosHoje.push(pacote.id);
        continue;
      }
      const criado = this.calendario.dia(new Date(pacote.criadoEm));
      if (criado <= anterior && !dias.has(anterior)) resultado.atrasados.push(pacote.id);
      else resultado.hoje.push(pacote.id);
    }
    return resultado;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-fila.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/controle-mofo/controle-mofo-fila.ts src/domain/controle-mofo/controle-mofo-fila.test.ts
git commit -m "feat(mofo): classifica a fila do dia útil."
```

