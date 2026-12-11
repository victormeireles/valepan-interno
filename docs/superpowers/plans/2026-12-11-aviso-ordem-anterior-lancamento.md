# Aviso de ordem anterior no lançamento — plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Na gravação de um lote novo de forno ou embalagem, perguntar com cartões se o lote vai na ordem aberta ou numa ordem mais antiga que ainda está atrás.

**Architecture:** `OrdemAnteriorLancamento` decide os cartões sem banco. `OrdemAnteriorRealizado` compara a etapa anterior com a atual. `OrdemAnteriorLancamentoConsulta` lê só os lotes das últimas 6 horas e chama a regra. As duas rotas de criação consultam antes de criar. `OrdemAnteriorEscolhaFluxo` interpreta a resposta no cliente. O diálogo marca o dia mais antigo e grava com **Lançar**.

**Tech Stack:** TypeScript, Vitest, React 19, Tailwind v4, Next.js.

**Spec:** `docs/superpowers/specs/2026-12-11-aviso-ordem-anterior-lancamento-design.md`

## Global Constraints

- Só lote novo de forno e de embalagem. Editar, excluir, fermentação, saídas, carga da tela e atualização automática ficam como estão.
- Corte: último lote da etapa anterior com menos de 6 horas corridas, no relógio do servidor. No instante exato de 6 horas, a ordem fica de fora. Sem lote nessa janela, grava como hoje.
- Mesmo pão: `produtoId`, `assadeiraId` e `tipoEstoqueId` iguais.
- Mais antiga: `dataProducao` anterior. No mesmo dia, `ordemPlanejamento` menor. Empate nos dois não entra.
- Atrás: realizado desta etapa menor que o da anterior. Igual ou maior fica de fora. Finalizada continua na pergunta.
- No forno, latas com latas, ou unidades com unidades quando a ordem não tem assadeira. Na embalagem, caixas contra `converterLtParaCaixasEmbalagem`. Sem assadeira, unidades do forno contra unidades embaladas.
- Cartões da mais antiga para a mais nova. A ordem aberta é o último, com faixa `voce-abriu`, e não vem marcada. A mais antiga vem marcada, com `ja-boleado` no forno e `ja-assado` na embalagem. As outras antigas ficam sem faixa.
- 409 `{ code: 'ordem-anterior', cartoes }` não cria lote. `destinoConfirmado: true` grava na ordem da URL e não pergunta de novo. `somenteVerificar: true` nunca cria: 200 `{ seguir: true }` ou o mesmo 409.
- Finalizada: a mesma ida reabre e então cria. Falha ao reabrir: 400 `Não deu para reabrir.` e o lote não é criado. Reabriu e o lote falhou: 500 `A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.`
- Rede caída na verificação: `Não deu para verificar. Tente de novo.` Rede caída no **Lançar**: `Não deu para lançar.`
- O diálogo de continuar ou finalizar vem depois da escolha do dia e usa a meta do cartão marcado. O cliente manda `somenteVerificar` só quando esse diálogo já ia aparecer na ordem aberta.
- Título do dia: `dd/MM`. Botão **Lançar** âmbar, largura inteira, alvo de pelo menos 44px. **Voltar** não grava.
- Testes: `npx vitest run <arquivo>`. Arquivo até 500 linhas. Função até 40 linhas.
- Ao mudar o que a rota responde, atualizar a ficha em `src/lib/api-docs/fichas-producao.ts` e rodar `npm run docs:api`.

## File structure

- `src/domain/producao-etapa/ordem-anterior-lancamento.ts` — cartões, ação da gravação, comparação de realizado, textos do lote e do dia
- `src/domain/producao-etapa/ordem-anterior-lancamento.test.ts` — regra pura
- `src/domain/producao-etapa/ordem-anterior-escolha-fluxo.ts` — o que o cliente faz com o HTTP
- `src/domain/producao-etapa/ordem-anterior-escolha-fluxo.test.ts`
- `src/lib/services/ordem-anterior-lancamento-consulta.ts` — lê lotes de 6 horas e monta as entradas
- `src/lib/services/ordem-anterior-lancamento-consulta.test.ts`
- `src/app/api/producao/forno/ordem/[ordemId]/lote/route.ts` — consulta antes de criar
- `src/app/api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote/route.ts` — o mesmo
- `src/lib/api-docs/fichas-producao.ts` — 409, `destinoConfirmado`, `somenteVerificar`
- `src/components/Realizado/etapa/OrdemAnteriorEscolhaDialog.tsx` — cartões, marca, **Lançar**, **Voltar**
- `src/components/ProducaoModal.tsx` — lote novo passa pelo fluxo; edição não

---

### Task 1: Regra dos cartões

**Files:**
- Create: `src/domain/producao-etapa/ordem-anterior-lancamento.ts`
- Test: `src/domain/producao-etapa/ordem-anterior-lancamento.test.ts`

**Interfaces:**
- Consumes: `shouldShowAssadeiraNomeTag`, `converterLtParaCaixasEmbalagem`, `ModoQuantidadeEtapa`, `EtapaQuantidade`, `AssadeiraMetaContext`
- Produces:
  - `OrdemAnteriorEntrada`, `OrdemAnteriorCartao`, `OrdemAnteriorFaixa`
  - `OrdemAnteriorLancamento.avaliar({ etapa, agora, aberta, candidatas }): OrdemAnteriorCartao[]`
  - `OrdemAnteriorAcao.decidir({ cartoes, destinoConfirmado, somenteVerificar }): 'perguntar' | 'seguir' | 'gravar'`
  - `OrdemAnteriorRealizado.forno(modo, fermentacao, forno): { anterior, atual }`
  - `OrdemAnteriorRealizado.embalagem({ assadeiraCtx, fornoAssadeiras, fornoUnidades, caixasEmbaladas, unidadesEmbaladas }): { anterior, atual }`
  - `tituloDiaOrdem(iso: string): string`
  - `rotuloQuantidadeLote(partes: { caixas, pacotes, unidades, kg, unidadeForno?: 'lt' | 'un' }): string`

- [ ] **Step 1: Write the failing test**

Crie `src/domain/producao-etapa/ordem-anterior-lancamento.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  OrdemAnteriorAcao,
  OrdemAnteriorLancamento,
  OrdemAnteriorRealizado,
  rotuloQuantidadeLote,
  tituloDiaOrdem,
  type OrdemAnteriorEntrada,
} from './ordem-anterior-lancamento';

const agora = new Date('2026-12-11T15:00:00.000Z');
const regra = new OrdemAnteriorLancamento();
const acao = new OrdemAnteriorAcao();
const realizado = new OrdemAnteriorRealizado();

function entrada(parcial: Partial<OrdemAnteriorEntrada> & Pick<OrdemAnteriorEntrada, 'ordemProducaoId'>): OrdemAnteriorEntrada {
  return {
    dataProducao: '2026-12-11',
    ordemPlanejamento: 1,
    produtoId: 'pao',
    assadeiraId: '60',
    tipoEstoqueId: 'valepan',
    produto: 'HB Brioche 60g',
    produzido: 0,
    meta: 40,
    unidade: 'lt',
    realizadoAnterior: 0,
    realizadoAtual: 0,
    ultimoLoteAnteriorEm: null,
    finalizada: false,
    ...parcial,
  };
}

const aberta = entrada({
  ordemProducaoId: 'hoje',
  dataProducao: '2026-12-11',
  ordemPlanejamento: 2,
});

describe('OrdemAnteriorLancamento', () => {
  it('sem lote da etapa anterior nas últimas 6 horas, a lista vem vazia', () => {
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [aberta] })).toEqual([]);
  });

  it('com 6 horas ou mais, a lista vem vazia; com menos de 6 horas, entra', () => {
    const noLimite = entrada({
      ordemProducaoId: 'limite',
      dataProducao: '2026-12-10',
      realizadoAnterior: 34,
      realizadoAtual: 20,
      ultimoLoteAnteriorEm: new Date(agora.getTime() - 6 * 60 * 60 * 1000).toISOString(),
    });
    const recente = entrada({
      ordemProducaoId: 'recente',
      dataProducao: '2026-12-10',
      realizadoAnterior: 34,
      realizadoAtual: 20,
      produzido: 20,
      meta: 34,
      ultimoLoteAnteriorEm: new Date(agora.getTime() - 6 * 60 * 60 * 1000 + 1).toISOString(),
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [noLimite] })).toEqual([]);
    const cartoes = regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [recente] });
    expect(cartoes.map((c) => c.ordemProducaoId)).toEqual(['recente', 'hoje']);
  });

  it('assadeira diferente ou tipo de estoque diferente fica de fora', () => {
    const base = {
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: new Date(agora.getTime() - 60_000).toISOString(),
    };
    const outraAssadeira = entrada({ ...base, ordemProducaoId: 'a', assadeiraId: '80' });
    const outroTipo = entrada({ ...base, ordemProducaoId: 't', tipoEstoqueId: 'damiao' });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [outraAssadeira, outroTipo] })).toEqual([]);
  });

  it('no mesmo dia só entra planejamento menor; data mais antiga entra mesmo com planejamento maior', () => {
    const recente = new Date(agora.getTime() - 60_000).toISOString();
    const mesmoDiaDepois = entrada({
      ordemProducaoId: 'depois',
      ordemPlanejamento: 3,
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    const mesmoDiaAntes = entrada({
      ordemProducaoId: 'antes',
      ordemPlanejamento: 1,
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    const ontem = entrada({
      ordemProducaoId: 'ontem',
      dataProducao: '2026-12-10',
      ordemPlanejamento: 9,
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [mesmoDiaDepois] })).toEqual([]);
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [mesmoDiaAntes] })[0]?.ordemProducaoId).toBe('antes');
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [ontem] })[0]?.ordemProducaoId).toBe('ontem');
  });

  it('realizado igual ou maior fica de fora; menor entra, inclusive finalizada', () => {
    const recente = new Date(agora.getTime() - 60_000).toISOString();
    const igual = entrada({
      ordemProducaoId: 'igual',
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 10,
      ultimoLoteAnteriorEm: recente,
    });
    const maior = entrada({ ...igual, ordemProducaoId: 'maior', realizadoAtual: 11 });
    const menor = entrada({
      ordemProducaoId: 'menor',
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 9,
      finalizada: true,
      ultimoLoteAnteriorEm: recente,
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [igual, maior] })).toEqual([]);
    const cartoes = regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [menor] });
    expect(cartoes[0]).toMatchObject({ ordemProducaoId: 'menor', vaiReabrir: true, marcada: true, faixa: 'ja-boleado' });
  });

  it('várias antigas voltam todas; a mais antiga vem marcada; a aberta vem por último sem marca', () => {
    const recente = new Date(agora.getTime() - 60_000).toISOString();
    const dia10 = entrada({
      ordemProducaoId: 'd10',
      dataProducao: '2026-12-10',
      ordemPlanejamento: 2,
      realizadoAnterior: 34,
      realizadoAtual: 20,
      produzido: 20,
      meta: 34,
      assadeiraNome: '60g nova preta',
      temMultiplasAssadeirasCadastradas: true,
      assadeiraCorHex: '#6b4a42',
      ultimoLoteAnteriorEm: recente,
    });
    const dia11cedo = entrada({
      ordemProducaoId: 'd11a',
      ordemPlanejamento: 1,
      realizadoAnterior: 8,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: recente,
    });
    const cartoes = regra.avaliar({
      etapa: 'embalagem',
      agora,
      aberta,
      candidatas: [dia11cedo, dia10],
    });
    expect(cartoes.map((c) => c.ordemProducaoId)).toEqual(['d10', 'd11a', 'hoje']);
    expect(cartoes[0]).toMatchObject({
      marcada: true,
      faixa: 'ja-assado',
      assadeira: '60g nova preta',
      assadeiraCorHex: '#6b4a42',
    });
    expect(cartoes[1]).toMatchObject({ marcada: false, faixa: null });
    expect(cartoes[2]).toMatchObject({ faixa: 'voce-abriu', marcada: false, vaiReabrir: false });
  });

  it('lote no futuro não entra', () => {
    const futura = entrada({
      ordemProducaoId: 'futura',
      dataProducao: '2026-12-10',
      realizadoAnterior: 10,
      realizadoAtual: 0,
      ultimoLoteAnteriorEm: new Date(agora.getTime() + 60_000).toISOString(),
    });
    expect(regra.avaliar({ etapa: 'forno', agora, aberta, candidatas: [futura] })).toEqual([]);
  });
});

describe('OrdemAnteriorAcao', () => {
  it('destino confirmado grava; com cartão pergunta; só verificar segue; senão grava', () => {
    const cartao = regra.avaliar({
      etapa: 'forno',
      agora,
      aberta,
      candidatas: [
        entrada({
          ordemProducaoId: 'antiga',
          dataProducao: '2026-12-10',
          realizadoAnterior: 10,
          realizadoAtual: 0,
          ultimoLoteAnteriorEm: new Date(agora.getTime() - 60_000).toISOString(),
        }),
      ],
    });
    expect(acao.decidir({ cartoes: cartao, destinoConfirmado: true, somenteVerificar: false })).toBe('gravar');
    expect(acao.decidir({ cartoes: cartao, destinoConfirmado: false, somenteVerificar: false })).toBe('perguntar');
    expect(acao.decidir({ cartoes: [], destinoConfirmado: false, somenteVerificar: true })).toBe('seguir');
    expect(acao.decidir({ cartoes: [], destinoConfirmado: false, somenteVerificar: false })).toBe('gravar');
  });
});

describe('OrdemAnteriorRealizado', () => {
  it('forno compara latas com latas e unidades com unidades', () => {
    expect(
      realizado.forno(
        'assadeiras',
        { assadeiras: 34, unidades: 800 },
        { assadeiras: 20, unidades: 400 },
      ),
    ).toEqual({ anterior: 34, atual: 20 });
    expect(
      realizado.forno(
        'unidades',
        { assadeiras: 0, unidades: 100 },
        { assadeiras: 0, unidades: 40 },
      ),
    ).toEqual({ anterior: 100, atual: 40 });
  });

  it('embalagem converte o forno em caixas; sem assadeira compara unidades', () => {
    expect(
      realizado.embalagem({
        assadeiraCtx: { unidadesPorAssadeira: 1, boxUnits: 2 },
        fornoAssadeiras: 260,
        fornoUnidades: 0,
        caixasEmbaladas: 100,
        unidadesEmbaladas: 0,
      }),
    ).toEqual({ anterior: 130, atual: 100 });
    expect(
      realizado.embalagem({
        assadeiraCtx: null,
        fornoAssadeiras: 0,
        fornoUnidades: 80,
        caixasEmbaladas: 0,
        unidadesEmbaladas: 30,
      }),
    ).toEqual({ anterior: 80, atual: 30 });
  });
});

describe('textos', () => {
  it('dia e quantidade do lote', () => {
    expect(tituloDiaOrdem('2026-12-10')).toBe('10/12');
    expect(rotuloQuantidadeLote({ caixas: 15, pacotes: 0, unidades: 0, kg: 0, unidadeForno: 'lt' })).toBe('15 lt');
    expect(rotuloQuantidadeLote({ caixas: 12, pacotes: 4, unidades: 0, kg: 0 })).toBe('12 cx · 4 pct');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/producao-etapa/ordem-anterior-lancamento.test.ts`

Expected: FAIL with `Failed to resolve import` or `OrdemAnteriorLancamento is not defined`

- [ ] **Step 3: Write minimal implementation**

Crie `src/domain/producao-etapa/ordem-anterior-lancamento.ts` com os tipos exportados no teste, as quatro classes/funções, e estas regras dentro de `avaliar`:

- Descarte a candidata com o mesmo `ordemProducaoId` da aberta.
- Exija `produtoId`, `assadeiraId` e `tipoEstoqueId` iguais.
- Exija data anterior, ou a mesma data com `ordemPlanejamento` menor.
- Exija `ultimoLoteAnteriorEm` com idade `>= 0` e `< 6 * 60 * 60 * 1000` milissegundos.
- Exija `realizadoAtual < realizadoAnterior`.
- Ordene por `dataProducao` e depois `ordemPlanejamento`, crescente.
- Lista vazia de antigas devolve `[]`.
- O primeiro cartão leva `marcada: true` e a faixa `ja-boleado` ou `ja-assado`. Os seguintes antigos levam `faixa: null` e `marcada: false`.
- A aberta entra no fim com `voce-abriu` e `marcada: false`.
- `vaiReabrir` copia `finalizada`.
- `assadeira` e `assadeiraCorHex` só saem quando `shouldShowAssadeiraNomeTag` é verdadeiro.

`OrdemAnteriorAcao.decidir`: `destinoConfirmado` devolve `gravar` sem olhar os cartões. Com cartões, `perguntar`. Sem cartões e `somenteVerificar`, `seguir`. O resto, `gravar`.

`OrdemAnteriorRealizado.forno` usa `assadeiras` no modo `assadeiras` e `unidades` no modo `unidades`. `embalagem` com `assadeiraCtx` usa `converterLtParaCaixasEmbalagem(fornoAssadeiras, assadeiraCtx)` contra `caixasEmbaladas`. Sem contexto, `fornoUnidades` contra `unidadesEmbaladas`.

`tituloDiaOrdem` parte `YYYY-MM-DD` em `dd/MM`. `rotuloQuantidadeLote` com `unidadeForno` devolve `` `${caixas} ${unidadeForno}` ``. Sem ela, junta as partes maiores que zero nesta ordem: `cx`, `pct`, `un`, `kg`, separadas por ` · `.

Mantenha cada função abaixo de 40 linhas. Se `avaliar` passar disso, extraia `filtrarAntigas` e `montarCartoes` no mesmo arquivo.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/producao-etapa/ordem-anterior-lancamento.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -f src/domain/producao-etapa/ordem-anterior-lancamento.ts src/domain/producao-etapa/ordem-anterior-lancamento.test.ts
git commit -m "feat(producao): decide quando perguntar a ordem anterior."
```

---

### Task 2: O que o cliente faz com a resposta

**Files:**
- Create: `src/domain/producao-etapa/ordem-anterior-escolha-fluxo.ts`
- Test: `src/domain/producao-etapa/ordem-anterior-escolha-fluxo.test.ts`

**Interfaces:**
- Consumes: `OrdemAnteriorCartao`, `requerConfirmacao`, `resolveEtapaContinuidade`, `EtapaContinuidadeResult`
- Produces:
  - `OrdemAnteriorEscolhaFluxo.precisaSoVerificar({ intent, continuidade }): boolean`
  - `OrdemAnteriorEscolhaFluxo.interpretarHttp({ fase, redeCaiu, status, body }): OrdemAnteriorRespostaHttp`
  - `OrdemAnteriorEscolhaFluxo.depoisDaMarca({ cartao, quantidadeNova, intent }): { mostrarContinuidade: boolean; continuaProduzindo: boolean }`
  - `MENSAGEM_VERIFICAR = 'Não deu para verificar. Tente de novo.'`
  - `MENSAGEM_LANCAR = 'Não deu para lançar.'`

`OrdemAnteriorRespostaHttp` é `{ tipo: 'perguntar'; cartoes: OrdemAnteriorCartao[] } | { tipo: 'seguir' } | { tipo: 'gravado' } | { tipo: 'falha'; mensagem: string }`.

- [ ] **Step 1: Write the failing test**

```ts
import { describe, expect, it } from 'vitest';
import { resolveEtapaContinuidade } from './etapa-continuidade-policy';
import {
  MENSAGEM_LANCAR,
  MENSAGEM_VERIFICAR,
  OrdemAnteriorEscolhaFluxo,
} from './ordem-anterior-escolha-fluxo';
import type { OrdemAnteriorCartao } from './ordem-anterior-lancamento';

const fluxo = new OrdemAnteriorEscolhaFluxo();

const cartao: OrdemAnteriorCartao = {
  ordemProducaoId: 'antiga',
  dataProducao: '2026-12-10',
  produto: 'HB Brioche 60g',
  produzido: 20,
  meta: 34,
  unidade: 'lt',
  faixa: 'ja-boleado',
  vaiReabrir: false,
  marcada: true,
};

describe('OrdemAnteriorEscolhaFluxo', () => {
  it('só verifica quando o diálogo de quantidade já ia aparecer', () => {
    const abaixo = resolveEtapaContinuidade({ totalProjetado: 10, metaReferencia: 34, unidade: 'lt' });
    const acima = resolveEtapaContinuidade({ totalProjetado: 40, metaReferencia: 34, unidade: 'lt' });
    expect(fluxo.precisaSoVerificar({ intent: 'salvar', continuidade: abaixo })).toBe(false);
    expect(fluxo.precisaSoVerificar({ intent: 'salvar-finalizar', continuidade: abaixo })).toBe(true);
    expect(fluxo.precisaSoVerificar({ intent: 'salvar', continuidade: acima })).toBe(true);
  });

  it('rede caída usa a frase da fase; 409 pergunta; seguir e gravado passam', () => {
    expect(fluxo.interpretarHttp({ fase: 'verificar', redeCaiu: true, status: 0, body: {} })).toEqual({
      tipo: 'falha',
      mensagem: MENSAGEM_VERIFICAR,
    });
    expect(fluxo.interpretarHttp({ fase: 'lancar', redeCaiu: true, status: 0, body: {} })).toEqual({
      tipo: 'falha',
      mensagem: MENSAGEM_LANCAR,
    });
    expect(
      fluxo.interpretarHttp({
        fase: 'lancar',
        redeCaiu: false,
        status: 409,
        body: { code: 'ordem-anterior', cartoes: [cartao] },
      }),
    ).toEqual({ tipo: 'perguntar', cartoes: [cartao] });
    expect(fluxo.interpretarHttp({ fase: 'verificar', redeCaiu: false, status: 200, body: { seguir: true } })).toEqual({
      tipo: 'seguir',
    });
    expect(fluxo.interpretarHttp({ fase: 'lancar', redeCaiu: false, status: 200, body: { loteId: 'l1' } })).toEqual({
      tipo: 'gravado',
    });
  });

  it('erro do servidor aparece como veio; os outros erros usam a frase da fase', () => {
    expect(
      fluxo.interpretarHttp({
        fase: 'lancar',
        redeCaiu: false,
        status: 400,
        body: { error: 'Não deu para reabrir.' },
      }),
    ).toEqual({ tipo: 'falha', mensagem: 'Não deu para reabrir.' });
    expect(fluxo.interpretarHttp({ fase: 'lancar', redeCaiu: false, status: 500, body: {} })).toEqual({
      tipo: 'falha',
      mensagem: MENSAGEM_LANCAR,
    });
  });

  it('depois da marca, continuidade usa produzido do cartão mais a quantidade nova', () => {
    expect(fluxo.depoisDaMarca({ cartao, quantidadeNova: 15, intent: 'salvar' })).toEqual({
      mostrarContinuidade: true,
      continuaProduzindo: true,
    });
    expect(fluxo.depoisDaMarca({ cartao, quantidadeNova: 1, intent: 'salvar-finalizar' })).toEqual({
      mostrarContinuidade: true,
      continuaProduzindo: false,
    });
    const cheio: OrdemAnteriorCartao = { ...cartao, produzido: 30, meta: 34 };
    expect(fluxo.depoisDaMarca({ cartao: cheio, quantidadeNova: 1, intent: 'salvar' })).toEqual({
      mostrarContinuidade: false,
      continuaProduzindo: true,
    });
  });
});
```

`salvar` com projetado `20 + 15 = 35` e meta `34` fica acima da meta, então `requerConfirmacaoAoContinuar` é verdadeiro. `salvar-finalizar` com `20 + 1 < 34` pede confirmação ao finalizar. `30 + 1` ainda abaixo, e `salvar` não pede confirmação ao continuar.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/domain/producao-etapa/ordem-anterior-escolha-fluxo.test.ts`

Expected: FAIL with failed import

- [ ] **Step 3: Write minimal implementation**

`precisaSoVerificar` devolve `requerConfirmacao(intent === 'salvar', continuidade)`.

`interpretarHttp`:

- `redeCaiu` na fase `verificar` devolve `MENSAGEM_VERIFICAR`. Na fase `lancar`, `MENSAGEM_LANCAR`.
- Status 409 com `body.code === 'ordem-anterior'` devolve `{ tipo: 'perguntar', cartoes: body.cartoes ?? [] }`.
- Status 200 com `body.seguir === true` devolve `{ tipo: 'seguir' }`.
- Status 200 nos outros casos devolve `{ tipo: 'gravado' }`.
- `body.error` string não vazia devolve `{ tipo: 'falha', mensagem: body.error }`.
- Qualquer outro status usa a frase da fase.

`depoisDaMarca` chama `resolveEtapaContinuidade` com `totalProjetado: cartao.produzido + quantidadeNova`, `metaReferencia: cartao.meta` e `unidade: cartao.unidade`. `continuaProduzindo` é `intent === 'salvar'`. `mostrarContinuidade` é `requerConfirmacao(continuaProduzindo, resultado)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/domain/producao-etapa/ordem-anterior-escolha-fluxo.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -f src/domain/producao-etapa/ordem-anterior-escolha-fluxo.ts src/domain/producao-etapa/ordem-anterior-escolha-fluxo.test.ts
git commit -m "feat(producao): interpreta a resposta da ordem anterior."
```

---

### Task 3: Consulta das últimas 6 horas

**Files:**
- Create: `src/lib/services/ordem-anterior-lancamento-consulta.ts`
- Test: `src/lib/services/ordem-anterior-lancamento-consulta.test.ts`

**Interfaces:**
- Consumes: `OrdemAnteriorLancamento`, `OrdemAnteriorAcao`, `OrdemAnteriorRealizado`, `derivarEscalarEtapa`, `resolveModoQuantidadeEtapa`, `resolverExibicaoCardEmbalagem`, `somarQuantidades`
- Produces: `OrdemAnteriorLancamentoConsulta.avaliar(input): Promise<{ tipo: 'perguntar'; cartoes: OrdemAnteriorCartao[] } | { tipo: 'seguir' } | { tipo: 'gravar' }>`

`avaliar` recebe `etapa: 'forno' | 'embalagem'`, `ordem: OrdemProducaoRecord`, `agora: Date`, `destinoConfirmado: boolean`, `somenteVerificar: boolean` e um `OrdemAnteriorFonte`.

`OrdemAnteriorFonte` tem:

- `lotesAnteriores(desdeIso: string, ateExclusiveIso: string)` — fermentação quando a etapa é forno; forno quando a etapa é embalagem. Cada item: `{ ordemProducaoId, produzidoEm }`.
- `quantidades(ordemIds: string[])` — devolve, por ordem, `{ anterior: EtapaQuantidade, atualForno: EtapaQuantidade, embalagem: { caixas, pacotes, unidades, kg } }`.
- `ordens(ids: string[])` — `OrdemProducaoRecord[]`.
- `apresentacao(ordem)` — `{ produto, assadeiraNome?, assadeiraCorHex?, temMultiplasAssadeirasCadastradas, assadeiraCtx }`. `assadeiraCtx` é `AssadeiraMetaContext | null`.

`destinoConfirmado: true` devolve `{ tipo: 'gravar' }` sem chamar a fonte.

A janela é `desde = agora - 6h` inclusive e `ate = agora + 1ms` exclusivo, passada para `lotesAnteriores`. Os ids vêm desses lotes mais o id da ordem aberta. Ordens fora desse conjunto não são lidas.

Para cada ordem, `ultimoLoteAnteriorEm` é o maior `produzidoEm` dos lotes anteriores dela. A aberta pode ficar com `null`.

No forno, `realizado` sai de `OrdemAnteriorRealizado.forno` e o cartão usa `derivarEscalarEtapa` com o pedido da ordem (`assadeiras` e `quantidade.unidades`) e a soma dos lotes de forno. `finalizada` é `fornoFinalizada`.

Na embalagem, `realizado` sai de `OrdemAnteriorRealizado.embalagem`. O cartão usa `resolverExibicaoCardEmbalagem` com o pedido `ordem.quantidade` e a soma dos lotes de embalagem. `finalizada` é `embalagemFinalizada`. A unidade `kg` entra no tipo do cartão.

A ação final é `OrdemAnteriorAcao.decidir`.

- [ ] **Step 1: Write the failing test**

Crie `src/lib/services/ordem-anterior-lancamento-consulta.test.ts`. A ordem mínima pode ser `as OrdemProducaoRecord`. A fonte em memória registra se foi chamada.

```ts
import { describe, expect, it } from 'vitest';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import {
  OrdemAnteriorLancamentoConsulta,
  type OrdemAnteriorFonte,
} from './ordem-anterior-lancamento-consulta';

const agora = new Date('2026-12-11T15:00:00.000Z');

function ordem(parcial: Partial<OrdemProducaoRecord> & Pick<OrdemProducaoRecord, 'id'>): OrdemProducaoRecord {
  return {
    dataProducao: '2026-12-11',
    dataFabricacaoEtiqueta: '2026-12-11',
    ordemPlanejamento: 2,
    produtoId: 'pao',
    assadeiraId: '60',
    tipoEstoqueId: 'valepan',
    observacao: '',
    assadeiras: 40,
    quantidade: { caixas: 20, pacotes: 0, unidades: 800, kg: 0 },
    fermentacaoFinalizada: false,
    fermentacaoMetaConfirmada: null,
    fermentacaoFinalizadaEm: null,
    fornoFinalizada: false,
    fornoMetaConfirmada: null,
    fornoFinalizadaEm: null,
    embalagemFinalizada: false,
    embalagemMetaConfirmada: null,
    embalagemFinalizadaEm: null,
    createdAt: agora.toISOString(),
    updatedAt: agora.toISOString(),
    ...parcial,
  } as OrdemProducaoRecord;
}

function fonte(parcial: Partial<OrdemAnteriorFonte> = {}): OrdemAnteriorFonte & { chamadas: number } {
  const base: OrdemAnteriorFonte & { chamadas: number } = {
    chamadas: 0,
    async lotesAnteriores() {
      base.chamadas += 1;
      return [];
    },
    async quantidades() {
      base.chamadas += 1;
      return new Map();
    },
    async ordens() {
      base.chamadas += 1;
      return [];
    },
    async apresentacao() {
      base.chamadas += 1;
      return { produto: 'HB Brioche 60g', temMultiplasAssadeirasCadastradas: false, assadeiraCtx: null };
    },
  };
  return Object.assign(base, parcial);
}

describe('OrdemAnteriorLancamentoConsulta', () => {
  it('forno com lote de 1 hora pergunta e marca a ordem antiga', async () => {
    const aberta = ordem({ id: 'hoje' });
    const antiga = ordem({ id: 'ontem', dataProducao: '2026-12-10', ordemPlanejamento: 1, assadeiras: 34 });
    const loteEm = new Date(agora.getTime() - 60 * 60 * 1000).toISOString();
    const f = fonte({
      async lotesAnteriores(desde, ate) {
        expect(desde).toBe(new Date(agora.getTime() - 6 * 60 * 60 * 1000).toISOString());
        expect(ate).toBe(new Date(agora.getTime() + 1).toISOString());
        return [{ ordemProducaoId: 'ontem', produzidoEm: loteEm }];
      },
      async ordens(ids) {
        expect(ids.sort()).toEqual(['hoje', 'ontem']);
        return [aberta, antiga];
      },
      async quantidades() {
        return new Map([
          ['hoje', { anterior: { assadeiras: 0, unidades: 0 }, atualForno: { assadeiras: 0, unidades: 0 }, embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 } }],
          ['ontem', { anterior: { assadeiras: 34, unidades: 0 }, atualForno: { assadeiras: 20, unidades: 0 }, embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 } }],
        ]);
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'forno',
      ordem: aberta,
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
    });
    expect(resultado.tipo).toBe('perguntar');
    if (resultado.tipo !== 'perguntar') return;
    expect(resultado.cartoes.map((c) => c.ordemProducaoId)).toEqual(['ontem', 'hoje']);
    expect(resultado.cartoes[0]?.marcada).toBe(true);
  });

  it('lote no instante de 6 horas grava direto', async () => {
    const aberta = ordem({ id: 'hoje' });
    const antiga = ordem({ id: 'limite', dataProducao: '2026-12-10' });
    const f = fonte({
      async lotesAnteriores() {
        return [{ ordemProducaoId: 'limite', produzidoEm: new Date(agora.getTime() - 6 * 60 * 60 * 1000).toISOString() }];
      },
      async ordens() {
        return [aberta, antiga];
      },
      async quantidades() {
        return new Map([
          ['limite', { anterior: { assadeiras: 10, unidades: 0 }, atualForno: { assadeiras: 0, unidades: 0 }, embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 } }],
        ]);
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'forno',
      ordem: aberta,
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
    });
    expect(resultado).toEqual({ tipo: 'gravar' });
  });

  it('destino confirmado não lê a fonte', async () => {
    const f = fonte({
      async lotesAnteriores() {
        throw new Error('não devia ler');
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'forno',
      ordem: ordem({ id: 'hoje' }),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
    });
    expect(resultado).toEqual({ tipo: 'gravar' });
    expect(f.chamadas).toBe(0);
  });

  it('embalagem pergunta quando 100 cx são menos que 130 cx do forno', async () => {
    const aberta = ordem({ id: 'hoje' });
    const antiga = ordem({ id: 'ontem', dataProducao: '2026-12-10', quantidade: { caixas: 130, pacotes: 0, unidades: 0, kg: 0 } });
    const f = fonte({
      async lotesAnteriores() {
        return [{ ordemProducaoId: 'ontem', produzidoEm: new Date(agora.getTime() - 60_000).toISOString() }];
      },
      async ordens() {
        return [aberta, antiga];
      },
      async quantidades() {
        return new Map([
          ['ontem', { anterior: { assadeiras: 260, unidades: 0 }, atualForno: { assadeiras: 260, unidades: 0 }, embalagem: { caixas: 100, pacotes: 0, unidades: 0, kg: 0 } }],
        ]);
      },
      async apresentacao() {
        return {
          produto: 'HB Brioche 60g',
          temMultiplasAssadeirasCadastradas: false,
          assadeiraCtx: { unidadesPorAssadeira: 1, boxUnits: 2 },
        };
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'embalagem',
      ordem: aberta,
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
    });
    expect(resultado.tipo).toBe('perguntar');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/services/ordem-anterior-lancamento-consulta.test.ts`

Expected: FAIL with failed import

- [ ] **Step 3: Write minimal implementation**

Implemente a classe e exporte `ordemAnteriorLancamentoConsulta` só no fim do arquivo, com a fonte real:

- Forno: `fermentacaoLoteRepository.listByProduzidoEmRange` e, nas quantidades, `fermentacaoLoteRepository.listByOrdemProducaoIds` mais `fornoLoteRepository.listByOrdemProducaoIds`.
- Embalagem: `fornoLoteRepository.listByProduzidoEmRange` e `embalagemLoteRepository.listByPedidoEmbalagemIds`.
- Ordens: `ordemProducaoRepository.findByIds`.
- Nomes: o mesmo mapa que `PainelFornoService.loadNameMaps` já monta (produto, tipo não entra no cartão, assadeira e cor). `temMultiplasAssadeirasCadastradas` vem de `assadeiraResolver.countOpcoesByProdutoIds` maior que 1. `assadeiraCtx` vem dos campos que `converterLtParaCaixasEmbalagem` já usa no painel de embalagem (`unidadesPorAssadeira` e `boxUnits`). Se a ordem não tem assadeira, `assadeiraCtx` é `null`.

Não liste ordens por data. O único caminho até uma ordem antiga é o id de um lote da janela, mais a ordem aberta.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/services/ordem-anterior-lancamento-consulta.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -f src/lib/services/ordem-anterior-lancamento-consulta.ts src/lib/services/ordem-anterior-lancamento-consulta.test.ts
git commit -m "feat(producao): busca a ordem anterior nas ultimas 6 horas."
```

---

### Task 4: Forno grava ou pergunta

**Files:**
- Modify: `src/app/api/producao/forno/ordem/[ordemId]/lote/route.ts`
- Modify: `src/lib/api-docs/fichas-producao.ts` (ficha `POST /api/producao/forno/ordem/[ordemId]/lote`)
- Test: `src/lib/services/ordem-anterior-gravacao-forno.test.ts`

**Interfaces:**
- Consumes: `ordemAnteriorLancamentoConsulta.avaliar`, `etapaReabrirService.reabrir`, `fornoLoteService.criarLotePorOrdem`
- Produces: o POST existente, com três saídas novas antes de criar o lote

- [ ] **Step 1: Write the failing test**

`decidirGravacaoForno` fica em `src/lib/services/ordem-anterior-gravacao-forno.ts`. O teste não chama `NextResponse`. A ordem pode ser `as OrdemProducaoRecord` com `id` e `fornoFinalizada`.

```ts
import { describe, expect, it, vi } from 'vitest';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { decidirGravacaoForno } from './ordem-anterior-gravacao-forno';

const agora = new Date('2026-12-11T15:00:00.000Z');
const cartoes = [{ ordemProducaoId: 'ontem', marcada: true }];

function ordem(fornoFinalizada: boolean): OrdemProducaoRecord {
  return { id: 'op-1', fornoFinalizada } as OrdemProducaoRecord;
}

describe('decidirGravacaoForno', () => {
  it('perguntar devolve 409 e não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'perguntar', cartoes }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 409, body: { code: 'ordem-anterior', cartoes } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('seguir devolve 200 e não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: true,
      consulta: { avaliar: async () => ({ tipo: 'seguir' }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { seguir: true } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('gravar com etapa aberta cria', async () => {
    const criar = vi.fn(async () => ({ loteId: 'l1' }));
    const resultado = await decidirGravacaoForno({
      ordem: ordem(false),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { loteId: 'l1' } });
  });

  it('etapa finalizada reabre e depois cria', async () => {
    const reabrir = vi.fn(async () => undefined);
    const criar = vi.fn(async () => ({ loteId: 'l1' }));
    await decidirGravacaoForno({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir,
      criar,
    });
    expect(reabrir).toHaveBeenCalledWith('op-1', 'forno');
    expect(criar).toHaveBeenCalled();
  });

  it('falha ao reabrir não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoForno({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: async () => {
        throw new Error('falhou');
      },
      criar,
    });
    expect(resultado).toEqual({ status: 400, body: { error: 'Não deu para reabrir.' } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('reabriu e o lote falhou', async () => {
    const resultado = await decidirGravacaoForno({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: async () => undefined,
      criar: async () => {
        throw new Error('falhou');
      },
    });
    expect(resultado).toEqual({
      status: 500,
      body: { error: 'A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.' },
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/services/ordem-anterior-gravacao-forno.test.ts`

Expected: FAIL with failed import

- [ ] **Step 3: Write minimal implementation**

`decidirGravacaoForno` chama `consulta.avaliar` com `etapa: 'forno'`. Nos ramos `perguntar` e `seguir`, devolve o status acima. No ramo `gravar`, se `ordem.fornoFinalizada`, chama `reabrir` dentro de try/catch com as duas mensagens do spec. Depois chama `criar`.

Em `route.ts`, depois de `findById` e antes de `fornoLoteService.criarLotePorOrdem`, chame `decidirGravacaoForno`. Se `status` não for 200 ou o body tiver `seguir` ou `code`, devolva `NextResponse.json(body, { status })`. No 200 de lote criado, siga o fluxo que já existe (notificação, revalidação, `{ message, loteId, insumoConsumo }`).

Atualize a ficha do POST de forno:

- `entrada`: o JSON atual, mais opcionais `destinoConfirmado` e `somenteVerificar`.
- `resposta`: lote criado, ou `{ seguir: true }` quando `somenteVerificar` não acha ordem antiga.
- `erros`: inclua `409 code ordem-anterior com cartoes`, `400 Não deu para reabrir.`, `500 A etapa reabriu, mas o lote não entrou.`

Rode `npm run docs:api`.

O `PUT` de `/api/producao/forno/lote/[loteId]` não muda.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/services/ordem-anterior-gravacao-forno.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -f src/lib/services/ordem-anterior-gravacao-forno.ts src/lib/services/ordem-anterior-gravacao-forno.test.ts src/app/api/producao/forno/ordem/[ordemId]/lote/route.ts src/lib/api-docs/fichas-producao.ts docs/api
git commit -m "feat(producao): forno pergunta a ordem anterior antes de gravar."
```

Se `docs/api` não estiver no git, o teste de cobertura da API indica o caminho. Inclua só o Markdown gerado por `npm run docs:api`.

---

### Task 5: Embalagem grava ou pergunta

**Files:**
- Create: `src/lib/services/ordem-anterior-gravacao-embalagem.ts`
- Modify: `src/app/api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote/route.ts`
- Modify: `src/lib/api-docs/fichas-producao.ts` (ficha `POST /api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote`)
- Test: `src/lib/services/ordem-anterior-gravacao-embalagem.test.ts`

**Interfaces:**
- Consumes: a mesma consulta, com `etapa: 'embalagem'`, e `etapaReabrirService.reabrir(id, 'embalagem')`
- Produces: o POST de embalagem com as mesmas três saídas do forno

- [ ] **Step 1: Write the failing test**

Crie `src/lib/services/ordem-anterior-gravacao-embalagem.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import { decidirGravacaoEmbalagem } from './ordem-anterior-gravacao-embalagem';

const agora = new Date('2026-12-11T15:00:00.000Z');
const cartoes = [{ ordemProducaoId: 'ontem', marcada: true }];

function ordem(embalagemFinalizada: boolean): OrdemProducaoRecord {
  return { id: 'op-1', embalagemFinalizada } as OrdemProducaoRecord;
}

describe('decidirGravacaoEmbalagem', () => {
  it('perguntar devolve 409 e não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoEmbalagem({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'perguntar', cartoes }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 409, body: { code: 'ordem-anterior', cartoes } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('seguir devolve 200 e não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoEmbalagem({
      ordem: ordem(false),
      agora,
      destinoConfirmado: false,
      somenteVerificar: true,
      consulta: { avaliar: async () => ({ tipo: 'seguir' }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { seguir: true } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('gravar com etapa aberta cria', async () => {
    const criar = vi.fn(async () => ({ loteId: 'l1' }));
    const resultado = await decidirGravacaoEmbalagem({
      ordem: ordem(false),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: vi.fn(),
      criar,
    });
    expect(resultado).toEqual({ status: 200, body: { loteId: 'l1' } });
  });

  it('etapa finalizada reabre e depois cria', async () => {
    const reabrir = vi.fn(async () => undefined);
    const criar = vi.fn(async () => ({ loteId: 'l1' }));
    await decidirGravacaoEmbalagem({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir,
      criar,
    });
    expect(reabrir).toHaveBeenCalledWith('op-1', 'embalagem');
    expect(criar).toHaveBeenCalled();
  });

  it('falha ao reabrir não cria', async () => {
    const criar = vi.fn();
    const resultado = await decidirGravacaoEmbalagem({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: async () => {
        throw new Error('falhou');
      },
      criar,
    });
    expect(resultado).toEqual({ status: 400, body: { error: 'Não deu para reabrir.' } });
    expect(criar).not.toHaveBeenCalled();
  });

  it('reabriu e o lote falhou', async () => {
    const resultado = await decidirGravacaoEmbalagem({
      ordem: ordem(true),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
      consulta: { avaliar: async () => ({ tipo: 'gravar' }) },
      reabrir: async () => undefined,
      criar: async () => {
        throw new Error('falhou');
      },
    });
    expect(resultado).toEqual({
      status: 500,
      body: { error: 'A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.' },
    });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/services/ordem-anterior-gravacao-embalagem.test.ts`

Expected: FAIL with failed import

- [ ] **Step 3: Write minimal implementation**

`decidirGravacaoEmbalagem` chama `consulta.avaliar` com `etapa: 'embalagem'`. `perguntar` devolve 409 `{ code: 'ordem-anterior', cartoes }`. `seguir` devolve 200 `{ seguir: true }`. `gravar` com `ordem.embalagemFinalizada` chama `reabrir(ordem.id, 'embalagem')`. Se `reabrir` rejeitar, devolve 400 `{ error: 'Não deu para reabrir.' }` e não chama `criar`. Se `reabrir` resolver e `criar` rejeitar, devolve 500 `{ error: 'A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.' }`. Etapa aberta chama `criar` direto e devolve 200 com o retorno de `criar`.

Na rota, chame isso depois que produto e tipo já foram achados, e antes de `embalagemLoteService.criarLotePorPedidoEmbalagem`. Status diferente de um lote criado devolve `NextResponse.json(body, { status })`. O 200 de lote criado continua com estoque, WhatsApp e revalidação como hoje.

Na ficha `POST /api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote`, a entrada ganha os opcionais `destinoConfirmado` e `somenteVerificar`. A resposta inclui `{ seguir: true }`. Os erros incluem `409 code ordem-anterior com cartoes`, `400 Não deu para reabrir.` e `500 A etapa reabriu, mas o lote não entrou.` Rode `npm run docs:api`.

O `PUT` de lote de embalagem não muda.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/services/ordem-anterior-gravacao-embalagem.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -f src/lib/services/ordem-anterior-gravacao-embalagem.ts src/lib/services/ordem-anterior-gravacao-embalagem.test.ts src/app/api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote/route.ts src/lib/api-docs/fichas-producao.ts docs/api
git commit -m "feat(producao): embalagem pergunta a ordem anterior antes de gravar."
```

---

### Task 6: Diálogo dos cartões

**Files:**
- Create: `src/components/Realizado/etapa/OrdemAnteriorEscolhaDialog.tsx`

**Interfaces:**
- Consumes: `OrdemAnteriorCartao`, `tituloDiaOrdem`, `Button`
- Produces: `OrdemAnteriorEscolhaDialog` com props `cartoes`, `rotuloLote`, `marcadoId`, `onMarcar(id)`, `onLancar`, `onVoltar`, `lancando`

Não há teste de página. O título do dia e o rótulo do lote já foram testados na Task 1.

- [ ] **Step 1: Write the component**

O componente não renderiza quando `cartoes` está vazio. Overlay `fixed inset-0 z-[60]`, fundo `bg-stone-900/50`, painel `max-w-md rounded-xl border border-border-default bg-surface p-6`.

Título: `Lote · {rotuloLote}`, `text-xl font-bold`.

Para cada cartão, um `button type="button"` com alvo mínimo de 44px de altura:

- Acima, uma linha com `tituloDiaOrdem(cartao.dataProducao)` em `text-lg font-extrabold tabular-nums` e a faixa, se houver.
- Faixa `ja-boleado`: texto `Já boleado`. `ja-assado`: `Já assado`. `voce-abriu`: `Você abriu`. Fundo amber-100 e texto amber-800 nas duas primeiras; stone-100 e stone-600 na última. `uppercase text-[11px] font-bold`.
- Se `vaiReabrir`, um segundo chip `Vai reabrir`, mesmo estilo amber.
- O cartão em si repete a linha da produção: ponto laranja, tag da assadeira quando `cartao.assadeira` existe (fundo `#f3e8e4`, texto `#6b4a42`, pill), nome, e `` `${produzido} ${unidade} / ${meta} ${unidade}` `` com o produzido em negrito tabular.
- Barra de 4px. Largura do preenchimento: meta `<= 0` fica 0; senão `Math.min(100, Math.round((produzido / meta) * 100))` por cento. Trilho stone-200, preenchimento `#ea580c`.
- O cartão cujo id é `marcadoId` tem borda `2px solid #d97706` e um rádio preenchido (`border-[5px] border-amber-600`). Os outros têm rádio vazio `border-2 border-stone-300`. `onClick` chama `onMarcar(cartao.ordemProducaoId)`.

Abaixo, `Button` `variant="primary"` `size="lg"` `fullWidth`, texto `Lançar`, `onClick={onLancar}`, `disabled={lancando}`. Depois, `Button` `variant="ghost"` `size="lg"` `fullWidth`, texto `Voltar`, `onClick={onVoltar}`.

`role="dialog"` `aria-modal="true"` `aria-labelledby` no título.

- [ ] **Step 2: Commit**

```bash
git add -f src/components/Realizado/etapa/OrdemAnteriorEscolhaDialog.tsx
git commit -m "feat(producao): mostra os dias para escolher a ordem."
```

---

### Task 7: O lote novo usa o diálogo

**Files:**
- Modify: `src/components/ProducaoModal.tsx`

**Interfaces:**
- Consumes: `OrdemAnteriorEscolhaFluxo`, `OrdemAnteriorEscolhaDialog`, `rotuloQuantidadeLote`, `executeSaveNovoLote`
- Produces: lote novo de forno, fermentação não entra; lote novo de embalagem e forno passam pela pergunta. Edição continua no `PUT` atual.

Fermentação também usa `ProducaoModal`. A pergunta só existe quando `mode` é `forno` ou `embalagem`.

- [ ] **Step 1: Estado e corpo do POST**

No modal, guarde `cartoesOrdemAnterior: OrdemAnteriorCartao[] | null`, `marcadoId: string | null` e `faseOrdemAnterior: 'verificar' | 'lancar' | null`.

`executeSaveNovoLote` hoje faz um POST e, se `!res.ok`, lança `data.error`. Para `mode` `forno` ou `embalagem`, troque esse trecho:

- Monte o corpo como hoje.
- Se `fluxo.precisaSoVerificar` for verdadeiro para o intent atual e a continuidade da ordem aberta, acrescente `somenteVerificar: true`. Essa primeira ida usa `fase: 'verificar'`.
- Se a pessoa já marcou um cartão, o endpoint usa o `ordemProducaoId` desse cartão (no forno, `/api/producao/forno/ordem/${id}/lote`; na embalagem, `/api/producao/embalagem/pedido/${id}/lote`) e o corpo leva `destinoConfirmado: true`. Essa ida usa `fase: 'lancar'`.
- `fetch` que rejeita é `redeCaiu: true`. Resposta JSON segue para `interpretarHttp`.
- `perguntar`: guarde `cartoes`, marque o cartão com `marcada: true`, não feche o modal, não zere o formulário, não suba foto.
- `falha`: `setMessage` com a mensagem, formulário intacto.
- `seguir`: não grave ainda. Deixe o diálogo de quantidade que `useEtapaLoteSubmit` já ia abrir seguir, e a gravação seguinte vai sem `somenteVerificar`.
- `gravado`: o caminho de sucesso que já existe (foto, `onSaveSuccess`, fechar).

O `PUT` de edição não recebe `destinoConfirmado` nem `somenteVerificar` e não abre este diálogo.

- [ ] **Step 2: Ordem da quantidade**

`useEtapaLoteSubmit` hoje abre o diálogo de quantidade antes do POST quando `requerConfirmacao` é verdadeiro. Para forno e embalagem em lote novo, a escolha da ordem vem antes:

- No clique de salvar ou salvar-e-finalizar, se `precisaSoVerificar`, chame o POST de verificação antes de `setPendingIntent`.
- Se a resposta for `perguntar`, não abra o diálogo de quantidade.
- No **Lançar** do diálogo novo, chame `depoisDaMarca`. Se `mostrarContinuidade`, abra o diálogo de quantidade já existente com o intent devolvido e a meta do cartão (`produzido + quantidadeNova` contra `cartao.meta`). Ao confirmar, grave com `destinoConfirmado` e o `continuaProduzindo` desse intent.
- Se `mostrarContinuidade` for falso, grave na hora.

**Voltar** do diálogo novo zera `cartoesOrdemAnterior` e não chama a rede.

- [ ] **Step 3: Rótulo**

`rotuloLote` no forno usa `rotuloQuantidadeLote` com `unidadeForno` `lt` quando `resolveModoQuantidadeEtapa(assadeiraId)` é `assadeiras`, senão `un`, e `caixas` igual ao número de assadeiras ou unidades digitadas. Na embalagem, passe caixas, pacotes, unidades e kg do formulário, sem `unidadeForno`.

Renderize `OrdemAnteriorEscolhaDialog` quando `cartoesOrdemAnterior` tiver itens. `lancando` é `isSubmitting`.

- [ ] **Step 4: Run the domain tests**

Run: `npx vitest run src/domain/producao-etapa/ordem-anterior-lancamento.test.ts src/domain/producao-etapa/ordem-anterior-escolha-fluxo.test.ts src/lib/services/ordem-anterior-lancamento-consulta.test.ts src/lib/services/ordem-anterior-gravacao-forno.test.ts src/lib/services/ordem-anterior-gravacao-embalagem.test.ts`

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add -f src/components/ProducaoModal.tsx src/components/Realizado/etapa/OrdemAnteriorEscolhaDialog.tsx
git commit -m "feat(producao): pergunta o dia antes de gravar o lote novo."
```

---

## Self-review

Cobertura do spec:

- Corte de 6 horas, mesmo pão, ordem mais antiga, realizado menor, finalizada: Task 1.
- Latas, unidades e caixas convertidas: Task 1 e a consulta da Task 3.
- Uma ida no caminho comum, 409 sem criar, `destinoConfirmado`, `somenteVerificar`: Tasks 2, 4 e 5.
- Cartões, faixas, marca, **Lançar**, **Voltar**, reabrir: Tasks 1, 6 e 7.
- Frases de rede, reabertura e lote que não entrou: Tasks 2, 4 e 5.
- Diálogo de quantidade depois da escolha: Tasks 2 e 7.
- Edição, fermentação, saídas e a carga da tela não entram: Tasks 4, 5 e 7.
