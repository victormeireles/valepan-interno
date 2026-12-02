# Estoque de produto acabado por lote — desenho

Data: 2026-12-02
Status: aguardando revisão do stakeholder

## Objetivo

O estoque de produto acabado passa a guardar, além do total, a quantidade de cada lote. O lote é a data de fabricação mais o número já usado na etiqueta, que é o dia do ano dessa data. A lista mostra o total e, ao expandir, os lotes. O ajuste vira uma contagem por lote. A saída feita na tela exige a data. A API de saídas aceita data ou número, e segue gravando sem lote quando nenhum dos dois vem.

## Fora desta versão

Painel de TV. Tela de saídas que hoje não é usada. Tornar a data obrigatória na API. Distribuir uma saída sem lote entre os lotes existentes. Preencher lote no estoque antigo. Editar o número do lote à mão. Módulo de permissão novo.

## Decisões fechadas

| Tópico | Decisão |
| --- | --- |
| Onde vive o total | `estoque_saldos` continua uma linha por tipo de estoque e produto |
| Onde vive o lote | Tabela nova `estoque_saldo_lotes`, só com data preenchida |
| Sem lote | Total menos a soma dos lotes. Não é linha. Pode ficar negativo |
| Identidade do lote | Tipo de estoque + produto + data de fabricação |
| Número | Dia do ano da data, a mesma conta de `loteFromDataFabricacaoEtiqueta` |
| O que a pessoa digita | A data. O número aparece calculado |
| Ajuste | Contagem absoluta por lote. A soma vira o total e Sem lote zera |
| Saída na tela | Exige data de fabricação, distinta da data da saída |
| API | `dataFabricacao` e `numeroLote` opcionais |
| Entrada | Data de fabricação do pedido de embalagem |
| Histórico antigo | Data e número ficam vazios |
| Gravação | Total, lote e movimento na mesma transação do banco |

## Dados

`estoque_saldos` não muda de chave nem de colunas. O total da lista, do painel e dos relatórios continua saindo dessa tabela.

`estoque_saldo_lotes`:

- `id`
- `tipo_estoque_id` e `produto_id`
- `data_fabricacao`, obrigatória
- `numero_lote`, obrigatório e igual ao dia do ano de `data_fabricacao`
- `caixas`, `pacotes`, `unidades` e `kg`, nos mesmos tipos de `estoque_saldos`
- `updated_at`
- único em (`tipo_estoque_id`, `produto_id`, `data_fabricacao`)

08/06/2026 e 08/06/2027 são dois lotes 159. Linha com as quatro quantidades em zero é apagada. Linha negativa permanece.

Sem lote é calculado na leitura, campo a campo: quantidade do total menos a soma das linhas de lote. O estoque já existente não ganha linha, então aparece inteiro como Sem lote.

`estoque_movimentos` ganha `data_fabricacao` e `numero_lote`. Os dois vazios, ou os dois preenchidos com o número igual ao dia do ano da data. O saldo gravado no movimento continua sendo o total do produto depois daquele passo. `embalagem_lote_id` segue apontando para o lote de processo da embalagem.

Não há backfill de quantidade nem de movimento.

A tabela nova segue a proteção de `estoque_saldos`: RLS ligado, sem acesso de `anon` nem `authenticated`, uso pelo servidor com `service_role`. Não cria linha em `modulos`. A permissão continua `interno_estoque`.

## Como o saldo anda

Quem altera estoque é `EstoqueLoteService`. Ele decide os deltas e chama a função `aplicar_movimentos_estoque_lote`. A função trava a linha do total, aplica cada delta no total, soma esse mesmo delta na linha do lote quando há data, apaga a linha se as quatro quantidades chegam a zero, e insere o movimento com o total resultante. Vários deltas da mesma operação entram numa chamada só. Falha desfaz tudo.

**Embalagem.** A entrada usa `dataFabricacaoEtiqueta` do pedido de embalagem, já copiada da ordem de produção. Isso vale para o crédito ao criar o lote na rota do pedido, para o delta ao atualizar o lote em `EmbalagemLoteService`, e para a baixa ao excluir um lote já creditado. Vários registros no mesmo dia somam no mesmo lote. O movimento de entrada leva data, número e `embalagem_lote_id`. A exclusão continua com origem `saida` e passa a levar a mesma data, para descontar o lote que tinha entrado. Sem essa data, o delta entra só no total e fica em Sem lote. Reduzir a quantidade embalada desconta desse mesmo lote.

**Ajustar.** O formulário manda a lista do que existe agora. Cada linha tem uma data válida e quantidades maiores ou iguais a zero. Data repetida é recusada no formulário e de novo no servidor. Lista vazia zera o produto. O serviço compara com os lotes atuais e com o Sem lote:

- lote novo ou alterado gera um ajuste com o delta daquela data
- lote que saiu da lista gera um ajuste com o delta negativo da quantidade anterior
- Sem lote diferente de zero gera um ajuste sem data, com o delta que o leva a zero
- nada mudou, nenhuma escrita

A ordem dos movimentos é a data de fabricação crescente, e o ajuste sem lote por último. O total final é a soma das linhas enviadas.

**Saída na tela.** A data de fabricação é obrigatória e diferente da data da saída, que já existe no formulário. Desconta desse lote e do total. Lote inexistente fica negativo. Os outros lotes e Sem lote não mudam.

**API `POST /api/public/saidas`.** O corpo ganha `dataFabricacao` (`YYYY-MM-DD`) e `numeroLote` (inteiro). Os dois são opcionais.

- Só data: calcula o número e desconta desse lote.
- Só número: a data usa o ano da data da saída. Se o número for maior que o dia do ano da saída, o ano é o anterior. Dia 366 num ano que não é bissexto recusa.
- Os dois, e o número não é o dia do ano da data: responde 400 e não grava.
- Nenhum: desconta só do total. Sem lote absorve e pode ficar negativo.
- Número fora de 1 a 366, data inválida, cliente ou produto inexistente: recusa, como a validação atual de quantidade vazia.

Estorno de saída devolve a quantidade ao mesmo lugar do movimento original: o lote gravado nele, ou Sem lote quando a data estava vazia.

## Tela

Rota atual do dashboard de estoque. O painel de TV não muda.

**Lista.** A linha do produto continua com o total. Ao expandir, cada lote com alguma quantidade diferente de zero aparece como `Lote 159 · 08/06/2026` mais as quantidades. Sem lote aparece no fim quando alguma das quatro quantidades não está num lote, inclusive negativa. Se uma quantidade de Sem lote for diferente de zero numa unidade que a lista escondia, essa coluna passa a aparecer. Sem nenhum lote identificado, expandir mostra só Sem lote.

**Ajustar.** Abre os lotes atuais, com data e quantidades. O número é só leitura. Dá para adicionar uma data ou remover uma linha. Sem lote aparece só para leitura, com o aviso de que zera ao salvar. Salvar sem linhas zera o produto. Data ausente, inválida ou repetida impede salvar.

**Saída.** O formulário atual ganha data de fabricação obrigatória e o número calculado. Sem data válida, não salva. A data da saída permanece o campo que já existe.

**Histórico.** Movimento com lote mostra `Lote 159 · 08/06/2026`. Sem data, a linha fica como hoje, sem rótulo.

## Peças

- `loteFromDataFabricacaoEtiqueta` segue sendo a única conversão de data para número.
- `dataFabricacaoFromNumeroLote` faz o inverso a partir do número e da data da saída.
- `EstoqueLoteChave` devolve vazio, par válido ou recusa.
- `EstoqueSaldoLoteCalculo` calcula Sem lote e o plano de deltas da contagem.
- `EstoqueSaldoLoteRepository` lê os lotes da lista e do formulário.
- `EstoqueRepository` passa a gravar data e número no movimento.
- `EstoqueLoteService` é a porta da embalagem, do ajuste, da saída da tela e da API.
- A lista, o ajuste, a saída e o histórico ganham componentes próprios na tela de estoque.
- `docs/API_SAIDAS.md` documenta os dois campos opcionais.

## Testes

- Data vira número e número vira data, na virada do ano e no dia 366.
- Sem lote fecha a conta e aceita negativo.
- Contagem substitui lotes, zera Sem lote e não grava quando nada mudou.
- Saída com lote não altera os outros lotes nem Sem lote, e cria linha negativa se o lote não existia.
- Saída sem lote altera só o total.
- API recusa data e número divergentes, número inválido e dia 366 fora de ano bissexto.
- Embalagem entra na data do pedido, e a exclusão do lote desconta dessa mesma data.
- Histórico mostra o lote só quando a data existe.
