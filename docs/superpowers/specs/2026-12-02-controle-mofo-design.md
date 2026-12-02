# Controle de mofo — desenho

Data: 2026-12-02
Status: aguardando revisão do stakeholder

## Objetivo

A nutrição acompanha pacotes físicos de pão até saber o dia em que o mofo foi visto. A fila de segunda a sexta existe para esse dia não virar chute: se o pacote fica um dia útil sem olhada e, na próxima vez, já está mofado, a data deixa de ser confiável. A segunda cobre o fim de semana, e esse atraso é aceito. A data de mofo é o dia em que a nutrição viu.

O clima de Resende fica ao lado, em mínima, máxima e milímetros, para ler a durabilidade junto com chuva e calor. Não trava o lançamento do pacote.

## Fora desta versão

Importar a planilha antiga. Amarrar pacote a lote de embalagem. Token do INMET. Open-Meteo. Rótulo confirmado pela nutrição. Tela de exclusão. Calendário de feriado.

## Decisões fechadas

| Tópico | Decisão |
| --- | --- |
| Unidade | Pacote físico. O mesmo produto na mesma data de produção pode ter vários |
| Produto | Cadastro já existente. A data de produção começa em hoje e pode ser trocada |
| Lançamento | Foto e observação opcionais. Lançar já é a olhada daquele dia |
| Saída da fila | Mofou, ou encerrou. Encerrar não cria data de mofo nem durabilidade |
| Data de mofo | Sugerida como hoje. Pode corrigir. Foto opcional. Sem foto, a data grava e o pacote fica sem foto |
| Encerrar | Motivo obrigatório: não está mais no local, ou pararam de acompanhar. A data é o dia da ação |
| Olhada | Segunda a sexta. Sábado e domingo registram, e a segunda pede olhada de novo |
| Atraso | Só dia útil pulado. Sexta olhada e segunda seguinte não é atraso |
| Feriado | Dia de semana conta. Não há calendário de feriado |
| Clima | tempo10, Resende. Job às 6h e às 11h, horário de Brasília |
| Números | Mínima, máxima e milímetros. Rótulo é calculado |
| Cortes | Abaixo de 5 mm não conta. De 5 a 25 mm, inclusive, moderada. Acima de 25 mm, forte. Máxima de 33 °C para cima é calor forte, com ou sem chuva |
| Buraco | Dia sem os três números fica vazio. Não manda e-mail |
| Falha do crawler | Um e-mail por rodada, para `RESEND_FROM_EMAIL`, com a URL que falhou |
| Correção | Nutrição pode preencher ou apagar os três números. Dia com número não é reescrito pelo job |
| Planilha | Não entra. O preenchimento dos pacotes começa do zero |

## Dados

Quatro tabelas, RLS ligado. `SELECT`, `INSERT` e `UPDATE` para `authenticated`. `DELETE` só com `(SELECT is_admin())`. A tela exige o módulo por cima disso. O cron grava o clima com `service_role`.

`controle_mofo_pacotes`:

- `id`
- `produto_id`, obrigatório, produto do cadastro
- `data_producao`, obrigatória, não futura
- `situacao`: `em_observacao`, `mofou` ou `encerrado`
- `foto_lancamento_path` e `observacao_lancamento`, opcionais
- `data_mofo`, `foto_mofo_path` e `observacao_mofo`, só quando mofou
- `encerramento_motivo`: `nao_localizado` ou `parou_de_acompanhar`, só quando encerrado
- `observacao_encerramento`, opcional
- `criado_por` e `created_at`

Não há unicidade de produto com data. Dois pacotes do mesmo pão no mesmo dia são dois registros. Data de mofo não pode ser futura nem anterior à data de produção. A durabilidade não é coluna: é `data_mofo` menos `data_producao`, em dias corridos. Pacote em observação mostra a idade, hoje menos a data de produção. Encerrado não tem durabilidade.

`controle_mofo_olhadas`:

- `id`
- `pacote_id`
- `usuario_id`
- `olhado_em`, com fuso
- `tipo`: `lancamento`, `conforme`, `mofo` ou `encerramento`

O dia da olhada é a data de `olhado_em` em `America/Sao_Paulo`. Lançar grava `lancamento`. Conforme, mofo e encerramento gravam o tipo correspondente.

`controle_mofo_clima_dias`, uma linha por data:

- `data`, chave, dia civil de Brasília
- `temp_min`, `temp_max` e `chuva_mm`, os três preenchidos ou os três vazios
- `origem`: `job` ou `nutricao`
- `chuva_rotulo`: `sem_chuva`, `moderada` ou `forte`, vazio quando os números estão vazios
- `calor_forte`, verdadeiro só quando a máxima é 33 °C ou mais
- `atualizado_em` e `atualizado_por`, este último só na correção humana

`controle_mofo_clima_config`, uma linha:

- `moderada_mm` = 5, `forte_mm` = 25, `calor_c` = 33
- `ultima_busca_em`, horário da última rodada em que a página e a consulta responderam

Fotos num bucket privado `controle-mofo`, só JPEG, até 4 MB. A tela mostra por link temporário de uma hora. Trocar a foto apaga o arquivo anterior.

Módulo `interno_controle_mofo`, aplicativo `interno`, grupo `producao`, no mesmo grupo já usado pelos módulos internos. Rótulo «Produção · Controle de mofo», rótulo curto «Mofo». Ajuda: ler abre a fila, o histórico e o clima. Editar lança, confere e corrige os números de um dia. Administrar vale como ler e editar, e muda os cortes.

## Fila

A rota `/controle-mofo` abre na fila. O histórico é a outra vista. O item fica no planejamento, no hub e no menu, ao lado de Reclamações.

A faixa do topo mostra a última busca que deu certo e quantos dos últimos 30 dias encerrados estão sem número. A contagem abre a lista para preencher mínima, máxima e milímetros. Não bloqueia o resto da tela.

A fila tem três grupos, nesta ordem: atrasados, para hoje, conferidos hoje. O terceiro começa recolhido. O cartão mostra produto, data de produção, idade em dias, última olhada e a foto de lançamento, se houver. As ações são Conforme, Mofou e Encerrar.

Num dia útil, o pacote em observação fica na fila até existir uma olhada naquela data. Está atrasado quando a data de criação em Brasília é anterior ou igual ao dia útil anterior e não há olhada nesse dia anterior. Pacote lançado hoje vai para conferidos hoje. Olhada de sábado ou domingo fica registrada e não conta como a olhada de sexta nem de segunda. Duas pessoas veem a mesma fila. A olhada de uma aparece para a outra na próxima carga da tela.

Conforme grava a olhada e tira o pacote do grupo do dia. Mofou abre data, foto e observação. A data sugerida é hoje. Sem foto, grava assim mesmo. Encerrar exige o motivo. Os dois mudam a situação e tiram o pacote da fila de vez. O pacote conferido hoje continua no grupo recolhido e ainda aceita mofo ou encerramento.

Novo pacote pede produto e data de produção. Foto e observação são opcionais. Salvar oferece lançar outro sem sair da tela.

Sábado e domingo a tela abre. Dá para lançar, marcar mofo e encerrar. Um conforme no fim de semana não dispensa a segunda.

O histórico filtra por situação, produto e período da data de produção. A linha mostra data de produção, produto, situação, dias, data de mofo, clima daquela data de produção e observação. Sem linha de clima, a coluna diz «sem clima». No computador é tabela. No telefone, linhas empilhadas. Abrir a linha mostra as fotos e as olhadas.

Foto acima de 4 MB é recusada. Data de produção futura, data de mofo futura ou data de mofo anterior à produção não salvam.

## Job do clima

Roda todo dia, inclusive fim de semana, às 6h e às 11h em `America/Sao_Paulo`. No cron da Vercel isso é `0 9 * * *` e `0 14 * * *`. A rota é `/api/cron/controle-mofo-clima` e exige `Authorization: Bearer` com `CRON_SECRET`, como as rotas de cron já existentes.

Cada rodada olha ontem e os 29 dias anteriores. Hoje não é gravado. O dia fecha à meia-noite de Brasília.

A fonte é a página `https://www.tempo10.com/south-america/brazil/rio-de-janeiro/resende/past`. O `#day` e o `#month` não vão ao servidor. A rodada lê nessa página o código `authorizationToken`, o `cityId` e o `rv` do script da página. Não grava o código. Se o script não trouxer `rv`, usa 17. Em seguida chama `https://www.tempo10.com/v1/past-weather` com `country=brazil`, `city=resende`, `city-id`, `day`, `month` e `rv`, no cabeçalho `Authority`. O ano não vai na URL. Do objeto `yearly`, usa a chave do ano daquela data. Lê `min_temp`, `max_temp` e `rain`.

Entra um dia só quando os três números vêm utilizáveis e a linha ainda está vazia. Dia que já tem número não é reescrito, venha do job ou da nutrição. Apagar os três números tira também os rótulos. A próxima rodada trata o dia como buraco. Ano ausente, ou valor que não é número, deixa o dia vazio e não é e-mail.

Os rótulos são gravados junto com os números. Abaixo de 5 mm, `sem_chuva`. De 5 a 25 mm, inclusive, `moderada`. Acima de 25 mm, `forte`. `calor_forte` quando a máxima é maior ou igual a 33. Mudar os cortes, ação de administrar, recalcula toda linha que tem número.

Se a página não responder, o código não vier no HTML, a consulta não responder ou o JSON não tiver `yearly`, a rodada manda um e-mail e não apaga clima já gravado. Vários dias com falha de consulta entram no mesmo e-mail, uma URL por linha. A URL da página é a que foi testada quando a página falha. A URL da consulta, com dia e mês, é a que foi testada quando a consulta falha. O destinatário e o remetente são `RESEND_FROM_EMAIL`. O assunto é «Controle de mofo — clima de Resende não atualizou». No máximo um e-mail por rodada. Falha do próprio envio não dispara outro envio. `ultima_busca_em` anda quando a página devolveu o código e ao menos uma consulta devolveu `yearly`. Se a página falha, ou nenhuma consulta devolve `yearly`, o horário não anda.

## Peças

- `ControleMofoFila` decide atrasado, para hoje e conferido hoje a partir das olhadas e do calendário de Brasília.
- `ControleMofoDurabilidade` calcula idade e durabilidade.
- `ControleMofoClimaRotulo` aplica os cortes.
- `Tempo10ClimaFonte` lê a página, o código e a consulta de um dia.
- `ControleMofoClimaJob` preenche buracos, atualiza a última busca e pede o e-mail de falha.
- `ControleMofoClimaEmail` manda o aviso pela Resend já usada no login.
- Repositórios próprios para pacote, olhada, dia de clima e a linha de cortes.
- A tela separa fila, lançamento, mofo, encerramento, histórico e correção do dia.
- O módulo entra no catálogo, na tabela `modulos`, no hub e no menu de planejamento.

## Testes

- Lançar hoje tira o pacote da fila do dia e ele volta no próximo dia útil.
- Olhada na sexta não marca atraso na segunda. Pular a quarta marca atraso na quinta.
- Conforme no sábado não dispensa a segunda.
- Mofo e encerramento saem da fila e permanecem no histórico. Conferido hoje ainda aceita mofo.
- Durabilidade só com data de mofo, em dias corridos. Encerrado não tem. Data de mofo antes da produção é recusada.
- Cortes: 4,9 mm não conta, 5 e 25 são moderada, 25,1 é forte, 33 °C é calor forte com chuva.
- Mudar o corte recalcula a série.
- O job preenche buraco nos 30 dias encerrados, ignora hoje e não reescreve dia com número.
- Ano ausente deixa o dia vazio e não manda e-mail.
- Página ou consulta quebrada manda um e-mail na rodada, com a URL testada, para `RESEND_FROM_EMAIL`.
- Quem só lê não lança, não confere e não corrige o clima. Quem edita faz os três. Quem administra muda os cortes.
- Foto acima de 4 MB é recusada. Mofo sem foto grava a data.
