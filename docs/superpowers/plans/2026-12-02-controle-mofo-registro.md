# Controle de mofo — registro

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lançar, conferir, mofar, encerrar e corrigir o clima, com foto opcional.

**Architecture:** `ControleMofoRegistro` valida com o domínio e grava por um repositório. A foto passa por `ControleMofoFotoStorage` antes da linha. A action só entra se o módulo permitir.

**Ordem:** depois de `2026-12-02-controle-mofo-tabela.md`. Antes da tela e do job.

**Tech Stack:** TypeScript, Vitest, Supabase storage.

**Spec:** `docs/superpowers/specs/2026-12-02-controle-mofo-design.md`

## Global Constraints

- Lançar grava `em_observacao` e olhada `lancamento`.
- Conforme só em `em_observacao`, olhada `conforme`.
- Mofo grava a data mesmo sem foto. Foto acima de 4 MB não grava nada.
- Encerrar exige `nao_localizado` ou `parou_de_acompanhar`. Não grava `data_mofo`.
- Corrigir clima grava os três números, rótulo, `origem = nutricao` e `atualizado_por`.
- Apagar os três números zera rótulos e `calor_forte`. A próxima rodada pode preencher.
- Mudar cortes recalcula toda linha com número.
- Quem só lê não chama estes métodos. A action usa `requireInternoModulo('interno_controle_mofo', 'editar')`. Cortes usam `administrar`.

## File structure

- `src/lib/services/controle-mofo-registro.ts`
- `src/lib/services/controle-mofo-foto-storage.ts`
- `src/data/controle-mofo/ControleMofoRepository.ts`
- `src/app/actions/controle-mofo-actions.ts`

---

### Task 1: Serviço com repositório falso

**Files:**
- Create: `src/lib/services/controle-mofo-registro.ts`
- Test: `src/lib/services/controle-mofo-registro.test.ts`

**Interfaces:**
- Consumes: `ControleMofoDurabilidade`, `ControleMofoClimaRotulo`, `CORTES_INICIAIS`
- Produces: `ControleMofoRegistro.lancar`, `conforme`, `mofar`, `encerrar`, `corrigirClima`, `limparClima`, `alterarCortes`

```ts
export interface NovoPacote {
  produtoId: string;
  dataProducao: string;
  observacao: string | null;
  foto: Uint8Array | null;
  usuarioId: string;
  agora: Date;
}
export interface ControleMofoRepositorio {
  inserirPacote(entrada: {
    produtoId: string;
    dataProducao: string;
    observacao: string | null;
    fotoPath: string | null;
    criadoPor: string;
  }): Promise<{ id: string }>;
  inserirOlhada(entrada: { pacoteId: string; usuarioId: string; olhadoEm: string; tipo: 'lancamento' | 'conforme' | 'mofo' | 'encerramento' }): Promise<void>;
  lerPacote(id: string): Promise<{ id: string; situacao: 'em_observacao' | 'mofou' | 'encerrado'; dataProducao: string } | null>;
  marcarMofo(entrada: { id: string; dataMofo: string; observacao: string | null; fotoPath: string | null }): Promise<void>;
  marcarEncerrado(entrada: { id: string; motivo: 'nao_localizado' | 'parou_de_acompanhar'; observacao: string | null }): Promise<void>;
  salvarClima(entrada: { data: string; tempMin: number; tempMax: number; chuvaMm: number; chuvaRotulo: 'sem_chuva' | 'moderada' | 'forte'; calorForte: boolean; usuarioId: string }): Promise<void>;
  limparClima(data: string): Promise<void>;
  lerCortes(): Promise<{ moderadaMm: number; forteMm: number; calorC: number }>;
  salvarCortes(cortes: { moderadaMm: number; forteMm: number; calorC: number }): Promise<void>;
  listarClimaPreenchido(): Promise<Array<{ data: string; tempMax: number; chuvaMm: number }>>;
}
```

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { ControleMofoRegistro, type ControleMofoRepositorio } from './controle-mofo-registro';

class Memoria implements ControleMofoRepositorio {
  pacotes: Array<Record<string, unknown>> = [];
  olhadas: Array<Record<string, unknown>> = [];
  clima: Array<Record<string, unknown>> = [];
  async inserirPacote(entrada: { produtoId: string; dataProducao: string; observacao: string | null; fotoPath: string | null; criadoPor: string }) {
    const id = `p${this.pacotes.length + 1}`;
    this.pacotes.push({ id, ...entrada, situacao: 'em_observacao', dataMofo: null });
    return { id };
  }
  async inserirOlhada(entrada: { pacoteId: string; usuarioId: string; olhadoEm: string; tipo: string }) {
    this.olhadas.push(entrada);
  }
  async lerPacote(id: string) {
    const pacote = this.pacotes.find((item) => item.id === id);
    return pacote ? { id, situacao: pacote.situacao as 'em_observacao', dataProducao: String(pacote.dataProducao) } : null;
  }
  async marcarMofo(entrada: { id: string; dataMofo: string; observacao: string | null; fotoPath: string | null }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, { ...entrada, situacao: 'mofou' });
  }
  async marcarEncerrado(entrada: { id: string; motivo: string; observacao: string | null }) {
    Object.assign(this.pacotes.find((item) => item.id === entrada.id)!, { ...entrada, situacao: 'encerrado', dataMofo: null });
  }
  async salvarClima(entrada: Record<string, unknown>) { this.clima.push(entrada); }
  async limparClima() { this.clima.push({ limpo: true }); }
  async lerCortes() { return { moderadaMm: 5, forteMm: 25, calorC: 33 }; }
  async salvarCortes() {}
  async listarClimaPreenchido() { return []; }
}

const agora = new Date('2026-12-02T15:00:00Z');

describe('ControleMofoRegistro', () => {
  it('lançar grava o pacote e a olhada de lançamento', async () => {
    const repo = new Memoria();
    const id = await new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' }).lancar({
      produtoId: 'prod', dataProducao: '2026-12-02', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    expect(id).toBe('p1');
    expect(repo.olhadas[0]).toMatchObject({ tipo: 'lancamento' });
  });

  it('produção futura não insere', async () => {
    const repo = new Memoria();
    await expect(new ControleMofoRegistro(repo, { upload: async () => 'x' }).lancar({
      produtoId: 'prod', dataProducao: '2026-12-03', observacao: null, foto: null, usuarioId: 'u', agora,
    })).rejects.toThrow('Data inválida');
    expect(repo.pacotes).toHaveLength(0);
  });

  it('mofo sem foto grava a data e foto grande não muda o pacote', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    const outro = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-11-13', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.mofar({ pacoteId: id, dataMofo: '2026-11-30', observacao: null, foto: null, usuarioId: 'u', agora });
    expect(repo.pacotes[0]).toMatchObject({ dataMofo: '2026-11-30', situacao: 'mofou' });
    await expect(registro.mofar({
      pacoteId: outro, dataMofo: '2026-11-30', observacao: null, foto: new Uint8Array(4194305), usuarioId: 'u', agora,
    })).rejects.toThrow('Foto muito grande. Máximo de 4 MB.');
    expect(repo.pacotes[1]).toMatchObject({ situacao: 'em_observacao', dataMofo: null });
  });

  it('encerrar não cria data de mofo', async () => {
    const repo = new Memoria();
    const registro = new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' });
    const id = await registro.lancar({
      produtoId: 'prod', dataProducao: '2026-12-02', observacao: null, foto: null, usuarioId: 'u', agora,
    });
    await registro.encerrar({ pacoteId: id, motivo: 'nao_localizado', observacao: null, usuarioId: 'u', agora });
    expect(repo.pacotes[0]).toMatchObject({ situacao: 'encerrado', dataMofo: null, motivo: 'nao_localizado' });
  });

  it('correção de 13,8 mm a 28 °C fica moderada e sem calor forte', async () => {
    const repo = new Memoria();
    await new ControleMofoRegistro(repo, { upload: async () => 'foto.jpg' }).corrigirClima({
      data: '2026-12-01', tempMin: 21, tempMax: 28, chuvaMm: 13.8, usuarioId: 'u',
    });
    expect(repo.clima[0]).toMatchObject({ chuvaRotulo: 'moderada', calorForte: false });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/services/controle-mofo-registro.test.ts`
Expected: FAIL, módulo inexistente

- [ ] **Step 3: Write minimal implementation**

`lancar` valida a data com o dia de `ControleMofoCalendario.dia(agora)`. Se houver foto, `validarFoto` antes do `upload`. Insere o pacote e a olhada `lancamento` com `olhadoEm = agora.toISOString()`.

`mofar` só segue se `lerPacote` está `em_observacao`. Valida a data. Foto opcional. `marcarMofo` e olhada `mofo`.

`encerrar` exige o motivo do tipo. `marcarEncerrado` e olhada `encerramento`.

`corrigirClima` lê os cortes, aplica `ControleMofoClimaRotulo` e chama `salvarClima`. `limparClima` delega. `alterarCortes` salva e, para cada linha de `listarClimaPreenchido`, chama `salvarClima` de novo com o rótulo novo. O `usuarioId` dessas regravações é o de quem alterou o corte.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/services/controle-mofo-registro.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/services/controle-mofo-registro.ts src/lib/services/controle-mofo-registro.test.ts
git commit -m "feat(mofo): registra pacote, olhada e correção do clima."
```

---

### Task 2: Repositório, foto e actions

**Files:**
- Create: `src/data/controle-mofo/ControleMofoRepository.ts`
- Create: `src/lib/services/controle-mofo-foto-storage.ts`
- Create: `src/app/actions/controle-mofo-actions.ts`

**Interfaces:**
- Consumes: `ControleMofoRepositorio`, `ControleMofoRegistro`
- Produces: actions `lancarPacoteMofo`, `conferirPacoteMofo`, `mofarPacote`, `encerrarPacoteMofo`, `corrigirClimaMofo`, `limparClimaMofo`, `alterarCortesMofo`

- [ ] **Step 1: Storage**

Classe no padrão de `ReclamacaoFotoStorage`. Bucket `controle-mofo`. Path `${pacoteId}/${randomUUID()}.jpg`. `contentType: image/jpeg`. `signedUrls` com 3600 segundos. `remove` não faz nada com lista vazia.

- [ ] **Step 2: Repository**

Implementar `ControleMofoRepositorio` com o client do servidor. `limparClima` dá update na data com os cinco campos nulos: `temp_min`, `temp_max`, `chuva_mm`, `chuva_rotulo`, `calor_forte`, e `origem` nula. `salvarClima` faz upsert pela `data` com `origem: 'nutricao'`. O job, em outro plano, grava `origem: 'job'` por um método `salvarClimaJob` que não mexe em linha já preenchida: update só onde os três números estão nulos, senão insert.

- [ ] **Step 3: Actions**

Cada action de escrita chama `requireInternoModulo('interno_controle_mofo', 'editar')`, menos `alterarCortesMofo`, que chama `administrar`. O usuário vem da sessão. Foto chega como `FormData` campo `foto`. Sem arquivo, `foto` é null.

- [ ] **Step 4: Commit**

```bash
git add src/data/controle-mofo/ControleMofoRepository.ts src/lib/services/controle-mofo-foto-storage.ts src/app/actions/controle-mofo-actions.ts
git commit -m "feat(mofo): grava pacote, foto e clima no Supabase."
```
