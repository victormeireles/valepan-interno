# Controle de mofo — durabilidade e clima

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Calcular durabilidade, rótulo de chuva e calor, e o que uma rodada grava.

**Architecture:** Classes puras. Dependem do calendário e dos tipos da fila em `2026-12-02-controle-mofo-dominio.md`. Não chamam rede nem banco.

**Ordem:** depois do domínio. Antes de `2026-12-02-controle-mofo-tabela.md`.

**Tech Stack:** TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-controle-mofo-design.md`

## Global Constraints

- Durabilidade só com `mofou`: `data_mofo` menos `data_producao`, em dias corridos. Encerrado não tem.
- Data de produção não futura. Data de mofo não futura e não anterior à produção. Mensagem: `Data inválida`.
- Foto acima de 4 MB é recusada. 4 MB exatos passa. Mensagem: `Foto muito grande. Máximo de 4 MB.`
- Cortes iniciais: abaixo de 5 mm não conta; de 5 a 25 inclusive é moderada; acima de 25 é forte; máxima ≥ 33 °C é calor forte com ou sem chuva.
- Janela: ontem e os 29 dias anteriores. Hoje não entra.
- Dia preenchido não é reescrito. Número ausente é buraco, sem URL. Consulta com `falhou` guarda a URL.
- Testes: `npx vitest run <arquivo>`.

## File structure

- `src/domain/controle-mofo/controle-mofo-durabilidade.ts`
- `src/domain/controle-mofo/controle-mofo-clima-rotulo.ts`
- `src/domain/controle-mofo/controle-mofo-clima-plano.ts`

---

### Task 1: Durabilidade, datas e foto

**Files:**
- Create: `src/domain/controle-mofo/controle-mofo-durabilidade.ts`
- Test: `src/domain/controle-mofo/controle-mofo-durabilidade.test.ts`

**Interfaces:**
- Consumes: `SituacaoPacote` de `controle-mofo-fila.ts`
- Produces: `idade(dataProducao, hoje): number`, `durabilidade(situacao, dataProducao, dataMofo): number | null`, `validarProducao`, `validarMofo`, `validarFoto(bytes)`

- [ ] **Step 1: Write the failing test**

```ts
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

  it('recusa foto acima de 4 MB', () => {
    expect(regra.validarFoto(4 * 1024 * 1024)).toBeNull();
    expect(regra.validarFoto(4 * 1024 * 1024 + 1)).toBe(
      'Foto muito grande. Máximo de 4 MB.',
    );
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-durabilidade.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

```ts
import type { SituacaoPacote } from './controle-mofo-fila';

const DATA = 'Data inválida';
const FOTO = 'Foto muito grande. Máximo de 4 MB.';
const LIMITE = 4 * 1024 * 1024;

export class ControleMofoDurabilidade {
  idade(dataProducao: string, hoje: string): number {
    return this.dias(dataProducao, hoje);
  }

  durabilidade(
    situacao: SituacaoPacote,
    dataProducao: string,
    dataMofo: string | null,
  ): number | null {
    if (situacao !== 'mofou' || !dataMofo) return null;
    return this.dias(dataProducao, dataMofo);
  }

  validarProducao(data: string, hoje: string): string | null {
    if (!this.iso(data) || data > hoje) return DATA;
    return null;
  }

  validarMofo(dataMofo: string, dataProducao: string, hoje: string): string | null {
    if (!this.iso(dataMofo) || dataMofo > hoje || dataMofo < dataProducao) return DATA;
    return null;
  }

  validarFoto(bytes: number): string | null {
    return bytes > LIMITE ? FOTO : null;
  }

  private dias(inicio: string, fim: string): number {
    const a = Date.parse(`${inicio}T12:00:00Z`);
    const b = Date.parse(`${fim}T12:00:00Z`);
    return Math.round((b - a) / 86_400_000);
  }

  private iso(valor: string): boolean {
    return /^\d{4}-\d{2}-\d{2}$/.test(valor) && !Number.isNaN(Date.parse(`${valor}T12:00:00Z`));
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-durabilidade.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/controle-mofo/controle-mofo-durabilidade.ts src/domain/controle-mofo/controle-mofo-durabilidade.test.ts
git commit -m "feat(mofo): calcula durabilidade e recusa data ou foto inválida."
```

---

### Task 2: Rótulo do clima

**Files:**
- Create: `src/domain/controle-mofo/controle-mofo-clima-rotulo.ts`
- Test: `src/domain/controle-mofo/controle-mofo-clima-rotulo.test.ts`

**Interfaces:**
- Consumes: nada
- Produces: `CortesClima`, `ChuvaRotulo`, `RotuloClima`, `CORTES_INICIAIS`, `ControleMofoClimaRotulo.aplicar(tempMax, chuvaMm, cortes)`

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { CORTES_INICIAIS, ControleMofoClimaRotulo } from './controle-mofo-clima-rotulo';

const rotulo = new ControleMofoClimaRotulo();

describe('ControleMofoClimaRotulo', () => {
  it('separa sem chuva, moderada e forte nas bordas', () => {
    expect(rotulo.aplicar(28, 4.9, CORTES_INICIAIS).chuvaRotulo).toBe('sem_chuva');
    expect(rotulo.aplicar(28, 5, CORTES_INICIAIS).chuvaRotulo).toBe('moderada');
    expect(rotulo.aplicar(28, 25, CORTES_INICIAIS).chuvaRotulo).toBe('moderada');
    expect(rotulo.aplicar(28, 25.1, CORTES_INICIAIS).chuvaRotulo).toBe('forte');
  });

  it('calor forte é independente da chuva', () => {
    expect(rotulo.aplicar(33, 0, CORTES_INICIAIS)).toEqual({
      chuvaRotulo: 'sem_chuva',
      calorForte: true,
    });
    expect(rotulo.aplicar(32.9, 30, CORTES_INICIAIS).calorForte).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-clima-rotulo.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

```ts
export interface CortesClima { moderadaMm: number; forteMm: number; calorC: number }
export type ChuvaRotulo = 'sem_chuva' | 'moderada' | 'forte';
export interface RotuloClima { chuvaRotulo: ChuvaRotulo; calorForte: boolean }
export const CORTES_INICIAIS: CortesClima = { moderadaMm: 5, forteMm: 25, calorC: 33 };

export class ControleMofoClimaRotulo {
  aplicar(tempMax: number, chuvaMm: number, cortes: CortesClima): RotuloClima {
    const chuvaRotulo: ChuvaRotulo =
      chuvaMm < cortes.moderadaMm ? 'sem_chuva' : chuvaMm <= cortes.forteMm ? 'moderada' : 'forte';
    return { chuvaRotulo, calorForte: tempMax >= cortes.calorC };
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-clima-rotulo.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/controle-mofo/controle-mofo-clima-rotulo.ts src/domain/controle-mofo/controle-mofo-clima-rotulo.test.ts
git commit -m "feat(mofo): calcula chuva e calor a partir dos cortes."
```

---

### Task 3: Plano da rodada

**Files:**
- Create: `src/domain/controle-mofo/controle-mofo-clima-plano.ts`
- Test: `src/domain/controle-mofo/controle-mofo-clima-plano.test.ts`

**Interfaces:**
- Consumes: `ControleMofoCalendario.janelaEncerrada`, `ControleMofoClimaRotulo.aplicar`, `CortesClima`, `RotuloClima`
- Produces: `DiaGravado`, `LeituraClima`, `GravacaoClima`, `PlanoClima`, `ControleMofoClimaPlano.montar(hoje, gravados, leituras, cortes)`

- [ ] **Step 1: Write the failing test**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-clima-plano.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

Dia sem leitura na janela é buraco. Dia preenchido é ignorado. `falhou` não grava número.

```ts
import { ControleMofoCalendario } from './controle-mofo-calendario';
import {
  ControleMofoClimaRotulo,
  type CortesClima,
  type RotuloClima,
} from './controle-mofo-clima-rotulo';

export interface DiaGravado { data: string; preenchido: boolean }
export interface LeituraClima {
  data: string;
  url: string;
  tempMin: number | null;
  tempMax: number | null;
  chuvaMm: number | null;
  falhou: boolean;
}
export interface GravacaoClima {
  data: string;
  tempMin: number;
  tempMax: number;
  chuvaMm: number;
  rotulo: RotuloClima;
}
export interface PlanoClima {
  gravar: GravacaoClima[];
  buracos: string[];
  falhasUrl: string[];
}

export class ControleMofoClimaPlano {
  constructor(
    private readonly calendario = new ControleMofoCalendario(),
    private readonly rotulo = new ControleMofoClimaRotulo(),
  ) {}

  montar(hoje: string, gravados: DiaGravado[], leituras: LeituraClima[], cortes: CortesClima): PlanoClima {
    const preenchidos = new Set(gravados.filter((dia) => dia.preenchido).map((dia) => dia.data));
    const porData = new Map(leituras.map((leitura) => [leitura.data, leitura]));
    const plano: PlanoClima = { gravar: [], buracos: [], falhasUrl: [] };
    for (const data of this.calendario.janelaEncerrada(hoje)) {
      if (preenchidos.has(data)) continue;
      const leitura = porData.get(data);
      if (!leitura || leitura.falhou) {
        if (leitura?.falhou) plano.falhasUrl.push(leitura.url);
        else plano.buracos.push(data);
        continue;
      }
      if (leitura.tempMin == null || leitura.tempMax == null || leitura.chuvaMm == null) {
        plano.buracos.push(data);
        continue;
      }
      plano.gravar.push({
        data,
        tempMin: leitura.tempMin,
        tempMax: leitura.tempMax,
        chuvaMm: leitura.chuvaMm,
        rotulo: this.rotulo.aplicar(leitura.tempMax, leitura.chuvaMm, cortes),
      });
    }
    return plano;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/controle-mofo/controle-mofo-clima-plano.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/controle-mofo/controle-mofo-clima-plano.ts src/domain/controle-mofo/controle-mofo-clima-plano.test.ts
git commit -m "feat(mofo): decide o que a rodada de clima grava."
```
