# Durabilidade no controle de lotes — desenho

Data: 2026-12-10
Status: aguardando revisão

## Objetivo

No topo de Controle de lotes, um gráfico dos últimos 30 dias mostra quantos dias cada pacote está durando. A nutrição lê a série antes da fila: pacote ainda conforme, e pacote que já saiu por mofo, aspecto visual ou outro.

## Fora desta versão

Projeção de prazo. Encerrado no gráfico. Filtro por produto. Clima no gráfico. Consulta nova. Tabela nova. Migration.

## Decisões fechadas

| Tópico | Decisão |
| --- | --- |
| Lugar | Depois do título e do aviso, antes das abas, em qualquer aba |
| Janela | Hoje e os 29 dias anteriores, dia civil de Brasília |
| Eixo horizontal | Data de produção. Rola para o lado e abre em hoje, à direita |
| Eixo vertical | Dias. A escala é o maior valor da janela, no mínimo 1 |
| Pacotes | Todos os produtos juntos. Uma barra por pacote |
| Cor | Só o resultado. Produto aparece no detalhe |
| Conforme | Barra vazada. Altura = idade (hoje menos a data de produção) |
| Não conforme | Barra cheia. Altura = data vista menos a data de produção. Cor pelo tipo |
| Encerrado | Não entra |
| Fim de semana | Sábado e domingo só entram se tiverem pacote |
| Dia útil vazio | Entra, coluna estreita, só a data |
| Ordem no dia | `criadoEm` crescente. Empate desempata por `id` |
| Toque | Fixa o detalhe. Toque de novo na mesma barra solta |
| Dados | Os pacotes que a tela já carrega |

## O que aparece

Título: **Durabilidade · 30 dias**. A área das barras tem 160px de altura, para a fila continuar logo abaixo.

A legenda fica sempre visível, nesta ordem: Ainda conforme, Mofo, Aspecto visual, Outro.

| Resultado | Desenho |
| --- | --- |
| Ainda conforme | Fundo transparente, borda tracejada stone-400 |
| Mofo | Cheia, rose-600 |
| Aspecto visual | Cheia, amber-600 |
| Outro | Cheia, stone-500 |

Cada coluna com pacote alarga o bastante para uma barra ao lado da outra. A área de toque é a faixa vertical inteira da coluna, com largura mínima de 44px por barra. A barra pintada pode ser mais baixa que essa faixa. Há um vão curto entre barras do mesmo dia.

Dia útil sem pacote mostra só `dd/MM`, sem barra e sem botão. Sábado e domingo sem pacote não geram coluna. O rótulo de toda coluna visível é `dd/MM`.

Pacote com 0 dias ganha uma marca de 4px na linha de base. O número continua 0. A marca não estica a escala: o eixo mostra 0 na base e o máximo no topo, em número tabular.

Toque na barra fixa o detalhe abaixo do gráfico. Toque na mesma barra solta. Toque em outra troca o fixo. Com o ponteiro sobre uma barra, o detalhe mostra essa barra. Fora dela, mostra a barra fixada. Sem ponteiro e sem fixo, a linha some.

A frase do detalhe, e o `aria-label` da barra, é uma só:

- Conforme, 0 dias: `{produto} · {dd/MM/yyyy} · lançado hoje`
- Conforme, 1 dia: `{produto} · {dd/MM/yyyy} · já dura 1 dia`
- Conforme, N dias: `{produto} · {dd/MM/yyyy} · já dura N dias`
- Não conforme, 0: `{produto} · {dd/MM/yyyy} · 0 dias · {tipo}`
- Não conforme, 1: `{produto} · {dd/MM/yyyy} · 1 dia · {tipo}`
- Não conforme, N: `{produto} · {dd/MM/yyyy} · N dias · {tipo}`

O tipo usa o rótulo já existente: Mofo, Aspecto visual, Outro.

Se não houver pacote na janela, o bloco inteiro diz **Nenhum pacote nos últimos 30 dias.** Nesse caso não há eixo, legenda nem colunas vazias.

Quem abre a tela vê o gráfico. Não há ação de edição nele.

## Série

`ControleMofoDurabilidadeSerie` recebe os pacotes e o dia de hoje (`YYYY-MM-DD` em Brasília) e devolve a série. Reusa `ControleMofoDurabilidade` para idade e durabilidade. `ControleMofoCalendario` ganha `fimDeSemana(iso)`, no mesmo critério do dia útil que já existe: a data à `T12:00:00Z`, sábado ou domingo.

Entrada de cada pacote: `id`, `produtoNome`, `dataProducao`, `criadoEm`, `situacao`, `dataMofo`, `naoConformidadeTipo`.

Saída:

- `colunas`: da mais antiga para hoje. Cada uma tem `data` e `barras`.
- `escalaMax`: o maior `dias` das barras, no mínimo 1. Série vazia usa 1 e a tela não desenha o eixo.
- `vazia`: verdadeira quando não há nenhuma barra.

Regras da barra:

- Fora da janela: não entra. A janela vai de `isoDia(hoje, -29)` até hoje, inclusive. O dia `isoDia(hoje, -30)` fica de fora. Feriado no meio da semana conta como dia de semana.
- `encerrado`: não entra.
- `em_observacao`: resultado `conforme`, `dias` = idade.
- `mofou` com data e tipo: `dias` = durabilidade, resultado = o tipo (`mofo`, `aspecto_visual` ou `outro`).
- `mofou` sem data ou sem tipo: a barra não entra. As outras seguem.

A tela não faz pedido novo para o gráfico. Falha ao carregar a página continua no erro que a página já mostra.

## Peças

- `ControleMofoCalendario.fimDeSemana`.
- `ControleMofoDurabilidadeSerie` e o teste ao lado, em `src/domain/controle-mofo/`.
- `ControleMofoDurabilidadeDetalhe` monta a frase, com teste próprio, em `src/features/controle-mofo/`.
- `ControleMofoDurabilidadeGrafico` desenha título, colunas, legenda, detalhe e o vazio. Entra em `ControleMofoPageClient` antes das abas.

O gráfico é coluna da própria tela. Cada dia muda de largura e o conjunto rola até hoje.

## Testes

Série:

- Considera hoje e os 29 dias anteriores. O dia `isoDia(hoje, -30)` fica de fora. Colunas visíveis são menos de 30 quando o fim de semana está vazio.
- Dia útil vazio permanece. Sábado e domingo vazios saem. Fim de semana com pacote permanece.
- Encerrado não vira barra.
- Em observação usa a idade. Não conforme usa a durabilidade e o tipo.
- Não conforme sem data ou sem tipo fica de fora, e o pacote vizinho permanece.
- Dois pacotes no mesmo dia saem por `criadoEm`, e o `id` desempata.
- Zero dias permanece 0. A escala é o maior valor, e no mínimo 1.
- Série sem barras fica vazia.

Detalhe:

- As seis frases acima, com data `dd/MM/yyyy` e o rótulo do tipo.

O desenho da coluna não tem teste de página.
