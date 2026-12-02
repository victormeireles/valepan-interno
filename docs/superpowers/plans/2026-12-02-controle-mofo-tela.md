# Controle de mofo — tela

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Abrir a fila do dia, o histórico e a correção do clima em `/controle-mofo`.

**Architecture:** A página de servidor exige `interno_controle_mofo` ler. O cliente classifica com `ControleMofoFila` e mostra três grupos. Lançar, mofo, encerrar e clima chamam as actions do plano de registro. Não há realtime: a próxima carga vê a olhada da outra pessoa.

**Ordem:** depois de `2026-12-02-controle-mofo-registro.md`. O job pode ser feito em paralelo depois do registro.

**Tech Stack:** Next.js 15, React 19, Tailwind, Material Icons, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-02-controle-mofo-design.md`

## Global Constraints

- Rota `/controle-mofo`. Hub e menu de planejamento, ao lado de Reclamações. Ícone `science`. Título `Controle de mofo`.
- Fundo stone-50, cartão branco, borda stone-200, ação amber-600, alvo de toque pelo menos 44px, `aria-label` em botão de ícone.
- Copy pt-BR. Grupos: `Atrasados`, `Para hoje`, `Conferidos hoje`. O terceiro começa recolhido.
- Botões: `Conforme`, `Mofou`, `Encerrar`, `Novo pacote`.
- Faixa: última busca e `N dias sem clima`. Não bloqueia a fila.
- Histórico filtra situação, produto e período. Sem clima na data de produção mostra `sem clima`.
- Sábado e domingo a tela abre. Conforme no fim de semana não dispensa a segunda. Isso já está na classe da fila.
- Quem só lê não vê os botões de escrita. Quem edita vê. Cortes só para administrar.

## File structure

- `src/app/controle-mofo/page.tsx`
- `src/features/controle-mofo/components/ControleMofoPageClient.tsx`
- `src/features/controle-mofo/components/ControleMofoFila.tsx`
- `src/features/controle-mofo/components/ControleMofoHistorico.tsx`
- `src/features/controle-mofo/components/ControleMofoClimaFaixa.tsx`
- `src/components/Hub/hub-nav-config.ts`
- `src/config/main-nav-operacao-groups.ts`
- `src/lib/auth/interno-route-access-map.ts`
- `src/lib/auth/interno-route-access-map.test.ts`

---

### Task 1: Acesso e navegação

**Files:**
- Modify: `src/lib/auth/interno-route-access-map.ts`
- Modify: `src/lib/auth/interno-route-access-map.test.ts`
- Modify: `src/components/Hub/hub-nav-config.ts`
- Modify: `src/config/main-nav-operacao-groups.ts`

**Interfaces:**
- Consumes: `interno_controle_mofo`
- Produces: prefixo `/controle-mofo` com nível `ler`. Item de hub e do grupo Planejamento.

- [ ] **Step 1: Write the failing test**

No teste do mapa, ao lado dos casos de `/reclamacoes`, esperar:

```ts
expect(map.resolve('/controle-mofo').requirement).toEqual({
  kind: 'modulo',
  modulo: 'interno_controle_mofo',
  nivel: 'ler',
});
```

Usar o formato real que o teste de `/reclamacoes` já afirma. Não inventar outro shape.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/auth/interno-route-access-map.test.ts`
Expected: FAIL, rota sem regra

- [ ] **Step 3: Register the route and the links**

No mapa, prefixo `/controle-mofo`, módulo `interno_controle_mofo`, nível `ler`.

No hub, em `HUB_PLANEJAMENTO_ITEMS`, depois de Reclamações:

```ts
{
  href: '/controle-mofo',
  title: 'Mofo',
  description: 'Fila de pacotes e clima de Resende',
  icon: 'science',
  moduloId: 'interno_controle_mofo',
}
```

No menu, o `match` de planejamento também aceita `/controle-mofo`. Filho com `label: 'Mofo'`, `icon: 'science'`, `moduloId: 'interno_controle_mofo'`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/auth/interno-route-access-map.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth/interno-route-access-map.ts src/lib/auth/interno-route-access-map.test.ts src/components/Hub/hub-nav-config.ts src/config/main-nav-operacao-groups.ts
git commit -m "feat(mofo): abre o controle de mofo no planejamento."
```

---

### Task 2: Fila, histórico e faixa

**Files:**
- Create: `src/app/controle-mofo/page.tsx`
- Create: `src/features/controle-mofo/components/ControleMofoPageClient.tsx`
- Create: `src/features/controle-mofo/components/ControleMofoFila.tsx`
- Create: `src/features/controle-mofo/components/ControleMofoHistorico.tsx`
- Create: `src/features/controle-mofo/components/ControleMofoClimaFaixa.tsx`

**Interfaces:**
- Consumes: `ControleMofoFila.classificar`, `ControleMofoDurabilidade.idade` e `durabilidade`, actions do registro
- Produces: a página `/controle-mofo`

- [ ] **Step 1: Page**

`page.tsx` chama `requireInternoModulo('interno_controle_mofo', 'ler')`, lê pacotes em observação com olhadas, pacotes do histórico, clima da janela e o nível do usuário. Passa isso ao client. Nível `administrar` liga o formulário dos cortes. Nível abaixo de `editar` esconde Novo pacote, Conforme, Mofou, Encerrar e a edição dos números.

- [ ] **Step 2: Fila**

Três seções na ordem atrasados, hoje, conferidos hoje. Conferidos hoje usa `<details>` fechado. Cartão: nome do produto, data de produção em pt-BR, `há N dias`, última olhada com nome de quem olhou, miniatura se houver `foto_lancamento_path`. Botões com altura mínima 44px.

`Conforme` chama `conferirPacoteMofo` e recarrega. `Mofou` abre data padrão hoje, foto e observação. Salvar sem foto chama a action mesmo assim. `Encerrar` exige o motivo nos dois valores. `Novo pacote` pede produto pesquisável do cadastro, data padrão hoje, foto e observação opcionais, e depois do salvar oferece `Lançar outro` sem fechar o formulário.

- [ ] **Step 3: Faixa e histórico**

A faixa mostra `ultima_busca_em` em pt-BR e a contagem de dias da janela sem os três números. O clique abre a lista desses dias. Cada dia tem mínima, máxima e milímetros. Salvar chama `corrigirClimaMofo`. Limpar os três campos chama `limparClimaMofo`.

O histórico tem filtros de situação, produto e intervalo de `data_producao`. A coluna de dias usa durabilidade quando `mofou` e idade quando `em_observacao`. Encerrado deixa a coluna vazia. Clima da data de produção mostra o rótulo, ou `sem clima`. No `md` é tabela. Abaixo disso, linhas empilhadas. Abrir a linha lista as olhadas e as fotos por URL assinada.

- [ ] **Step 4: Commit**

```bash
git add src/app/controle-mofo/page.tsx src/features/controle-mofo/components
git commit -m "feat(mofo): mostra a fila, o histórico e o clima."
```
