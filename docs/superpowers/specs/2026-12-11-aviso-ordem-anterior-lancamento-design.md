# Aviso de ordem anterior no lançamento — desenho

Data: 2026-12-11
Status: aguardando revisão

## Objetivo

Ao gravar um lote novo de forno ou de embalagem, se existir uma ordem mais antiga do mesmo pão ainda atrás da etapa anterior, a tela pergunta em qual dia lançar. A pessoa vê os dias como o cartão da produção, o mais antigo já vem marcado, e confirma em **Lançar**.

O caso que isso evita: a fermentação ficou na ordem de ontem, o forno (ou a embalagem) lançou na ordem de hoje, e o dia seguinte produz a mais.

## Fora desta versão

Editar lote. Excluir lote. Fermentação. Saídas. Carga da tela e atualização automática. Bloquear o lançamento. Trocar o lote de ordem depois de gravado.

## Decisões fechadas

| Tópico | Decisão |
| --- | --- |
| Quando | Dentro da gravação do lote novo. A lista do dia não muda |
| Etapas | Forno, com a fermentação atrás. Embalagem, com o forno atrás |
| Corte | Último lote da etapa anterior com menos de 6 horas. Com 6 horas ou mais, grava como hoje |
| Mesmo pão | `produtoId`, `assadeiraId` e `tipoEstoqueId` iguais |
| Mais antiga | `dataProducao` anterior. No mesmo dia, `ordemPlanejamento` menor |
| Atrás | Realizado desta etapa menor que o da anterior. Igual ou maior fica de fora |
| Finalizada | Continua na pergunta. **Lançar** nela reabre e grava |
| Cartões | A ordem aberta e cada ordem mais antiga que se encaixa. A mais antiga vem marcada |
| Escolha | Marca no cartão e botão **Lançar**. **Voltar** não grava |
| Rede no caminho comum | Uma ida, a que já grava. Ida extra só com ordem antiga, ou quando o diálogo de quantidade já ia aparecer |

## Quem entra na pergunta

A busca começa pelos lotes da etapa anterior com `produzidoEm` a menos de 6 horas do horário do servidor. São 6 horas corridas, não dia civil. No instante exato de 6 horas, a ordem fica de fora. Sem lote nessa janela, a gravação segue como hoje.

Desses lotes, a ordem entra quando todas as condições valem:

- Mesmo `produtoId`, mesmo `assadeiraId` e mesmo `tipoEstoqueId` da ordem aberta.
- Estritamente mais antiga: data de produção anterior, ou a mesma data com `ordemPlanejamento` menor. Empate nos dois não entra.
- O realizado desta etapa é menor que o realizado da etapa anterior.

A etapa finalizada entra do mesmo jeito. A ordem aberta não entra como candidata.

No forno, os dois realizados estão na mesma conta da ordem: latas, ou unidades quando a ordem não usa assadeira. Na embalagem, as caixas já embaladas são menores que o forno convertido por `converterLtParaCaixasEmbalagem`, a mesma conta de `buildEmbalagemCadeiaBarras`. Ordem de embalagem sem assadeira compara as unidades do forno com as unidades embaladas.

Várias ordens podem entrar. A mais antiga é a primeira pela data e, no mesmo dia, pelo planejamento.

A consulta não varre o histórico do produto. Ela parte dos lotes da etapa anterior dentro das 6 horas e só então lê as ordens e o realizado desta etapa desses ids.

## Gravação

Rotas que passam a consultar: `POST /api/producao/forno/ordem/[ordemId]/lote` e `POST /api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote`. O pedido de embalagem é a ordem. O `PUT` de edição não consulta.

Sem ordem antiga, e sem o pedido de só verificar, o lote é criado nessa mesma ida.

Com ordem antiga e sem destino confirmado, a resposta é 409, o lote não é criado, e o corpo é `{ code: 'ordem-anterior', cartoes }`. Os cartões vêm da mais antiga para a mais nova. A ordem aberta é o último item. Cada cartão tem:

- `ordemProducaoId`
- `dataProducao` (`YYYY-MM-DD`; o título na tela é `dd/MM`)
- `produto`
- `assadeira` e `assadeiraCorHex`, só quando `shouldShowAssadeiraNomeTag` já mostraria a tag
- `produzido`, `meta` e `unidade` do cartão desta etapa (`lt`, `un`, `cx` ou `pct`)
- `faixa`: `ja-boleado` no forno, `ja-assado` na embalagem, só no cartão mais antigo; `voce-abriu` na ordem que ela abriu; as outras ordens antigas ficam sem faixa
- `vaiReabrir`: verdadeiro quando a etapa desta ordem está finalizada
- `marcada`: verdadeiro só na mais antiga

A ordem aberta não é candidata. Ela entra no fim da lista para o cartão **Você abriu**.

`destinoConfirmado: true` grava na ordem da URL e não pergunta de novo. Se essa etapa está finalizada, a mesma ida reabre e, em seguida, cria o lote. Reabrir usa o mesmo efeito de `reabrirEtapa`: a etapa volta a aberta e será preciso finalizar de novo.

`somenteVerificar: true` nunca cria lote. Sem ordem antiga, responde 200 `{ seguir: true }`. Com ordem antiga, responde o mesmo 409. O cliente manda isso só quando o diálogo de continuar ou finalizar já ia aparecer na ordem aberta. Assim a escolha do dia acontece antes, e a meta usada é a da ordem marcada.

Depois da escolha, se a ordem marcada pedir esse diálogo de quantidade, ele aparece e a gravação seguinte leva o `continuaProduzindo` dele. Sem esse diálogo, a gravação seguinte sai direto, com `destinoConfirmado: true` na ordem marcada.

## O que a pessoa vê

A pergunta substitui um erro. O formulário continua aberto por baixo, com a quantidade digitada. Nada é gravado até **Lançar**.

Título: **Lote** e a quantidade já digitada, na unidade do cartão. No forno, latas ou unidades. Na embalagem, as quantidades maiores que zero, nesta ordem: caixas, pacotes, unidades, kg.

Cada dia tem o título `dd/MM` e, embaixo, o cartão da produção: ponto, tag da assadeira quando couber, nome, realizado / meta e a barra. A barra usa realizado sobre meta. Meta zero deixa a barra vazia.

O cartão mais antigo começa marcado. Tocar outro cartão move a marca. A faixa **Já boleado** ou **Já assado** permanece nesse cartão mais antigo. **Você abriu** permanece na ordem em que o formulário foi aberto. Etapa finalizada mostra também **Vai reabrir**.

**Lançar** é o botão âmbar, largura inteira, com alvo de pelo menos 44px. Grava na ordem marcada. **Voltar** fica abaixo, fecha a pergunta e não grava.

## Falhas

- A verificação não responde: **Não deu para verificar. Tente de novo.** Nada gravado. O formulário segue preenchido.
- **Lançar** não responde: **Não deu para lançar.** A escolha continua na tela. Nada gravado.
- A reabertura falha: o lote não é criado. **Não deu para reabrir.**
- A etapa reabre e o lote não é criado: a etapa fica aberta. **A etapa reabriu, mas o lote não entrou. Finalize de novo ao concluir.**

## Peças

- `OrdemAnteriorLancamento`, em `src/domain/producao-etapa/ordem-anterior-lancamento.ts`. Recebe a ordem aberta, as candidatas já carregadas e o instante de agora. Devolve os cartões, ou lista vazia. Não lê banco.
- `OrdemAnteriorLancamentoConsulta`, em `src/lib/services/`. Lê os lotes das últimas 6 horas e chama `OrdemAnteriorLancamento`.
- As duas rotas de criação de lote chamam a consulta antes de criar. Com 409, não criam. Com `destinoConfirmado`, criam. Finalizada reabre antes de criar.
- `OrdemAnteriorEscolhaDialog`, em `src/components/Realizado/etapa/`. Forno e embalagem usam o mesmo diálogo. O corpo do 409 preenche datas, números e faixas.

## Testes

`OrdemAnteriorLancamento`:

- Sem lote da etapa anterior nas últimas 6 horas, a lista vem vazia.
- Com 6 horas ou mais, a lista vem vazia. Com menos de 6 horas, a ordem entra.
- Assadeira diferente ou tipo de estoque diferente fica de fora.
- No mesmo dia, só entra planejamento menor. Data mais antiga entra mesmo com planejamento maior que o da ordem aberta.
- Realizado desta etapa igual ou maior que o da anterior fica de fora. Menor entra, inclusive com a etapa finalizada.
- Várias ordens antigas voltam todas. A mais antiga vem marcada e com a faixa da etapa. A ordem aberta vem por último, com **Você abriu**, e não vem marcada.
- No forno, latas com latas, e unidades com unidades. Na embalagem, o forno convertido por `converterLtParaCaixasEmbalagem`. Sem assadeira, unidades com unidades.

Consulta e gravação:

- Sem confirmação e com ordem antiga, a rota responde 409 e não cria o lote.
- Com `destinoConfirmado`, cria na ordem da URL e não devolve cartões.
- Ordem finalizada: reabre e então cria. Falha ao reabrir não cria o lote.
- `somenteVerificar` não cria lote.
