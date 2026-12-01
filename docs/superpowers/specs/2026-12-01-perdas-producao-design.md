# Perdas de produção — desenho

Data: 2026-12-01
Status: aguardando revisão do stakeholder

## Objetivo

O tablet de fermentação, forno e embalagem ganha uma tela para cadastrar perda de produção. Cada perda é um lote com foto, data, turno, quantidade e observação opcional. Na fermentação e no forno o lote também aponta um produto. Na embalagem não há produto, e a quantidade é em kg.

O cadastro só registra. Não altera a produção realizada, o estoque nem a fila de perdas do fluxo.

## Fora desta versão

Trocar os turnos de Configuração da operação pelos turnos de Pessoas. Painel de TV. Saídas e etiquetas. Motivo em lista fechada. Filtro por turno ou por produto. Módulo de permissão novo. Desconto de estoque ou de quantidade realizada.

## Rotas e menu

Três rotas, uma tela. A rota define o setor:

- `/perdas/fermentacao`
- `/perdas/forno`
- `/perdas/embalagem`

No menu, no celular e no desktop, dentro de Produção, Fermentação, Forno e Embalagem deixam de ser link direto. Cada um abre dois destinos:

- Produção → `/realizado/fermentacao`, `/realizado/forno` ou `/realizado/embalagem`
- Perdas → a rota nova do mesmo setor

Saídas e Etiquetas continuam link direto. O endereço antigo do realizado continua abrindo a produção. Com a rota de perdas aberta, o item Perdas daquele setor fica ativo. Com o realizado aberto, o item Produção fica ativo.

No Início, o cartão de Fermentação, Forno e Embalagem deixa de ser um link único. O cartão mostra o setor e dois destinos, Produção e Perdas, cada um com alvo de toque de pelo menos 44px. Os outros cartões ficam como estão.

A permissão é a do setor, no mesmo nível do realizado: fermentação exige `interno_fermentacao` em editar, forno exige `interno_forno` em editar, embalagem exige `interno_embalagem` em editar. A página e a action conferem de novo. Não cria linha em `modulos`.

## O lote

Tabela `producao_perdas`. Uma linha é um lote.

- `id`
- `etapa`, `fermentacao`, `forno` ou `embalagem`
- `data`, dia civil, fuso `America/Sao_Paulo`
- `turno_id`, referência a `pessoas_turnos`, obrigatório
- `produto_id`, referência a `produtos`, nulo na embalagem
- `quantidade`, numérica, maior que zero
- `observacao`, texto, nulo, no máximo 500 caracteres
- `foto_url`, `foto_id`, `foto_uploaded_at`, os três obrigatórios
- `criado_por`, no mesmo critério dos lotes de produção
- `created_at`, `updated_at`

A unidade não é coluna. Fermentação e forno são latas. Embalagem é kg.

Fermentação e forno exigem `produto_id` de produto ativo. Embalagem exige `produto_id` nulo. A constraint da tabela recusa os dois casos errados. Latas são inteiras e no mínimo 1, também na constraint. Kg aceita até 3 casas decimais.

O turno vem de Pessoas, pelo nome exato do setor ativo:

- fermentação → Produção
- forno → Forno
- embalagem → Embalagem

Mais de um setor ativo com o mesmo nome conta como setor inexistente. A lista de perdas filtra por `etapa`, então continua visível se o setor for renomeado. O formulário só oferece turnos ativos daquele setor. Perda antiga continua mostrando o nome do turno mesmo depois de desativado.

A foto sobe para o Drive no mesmo caminho das fotos de produção, com o tipo `perda`. Trocar a foto apaga a anterior no Drive depois que a linha nova está salva. Remover o lote apaga a linha e, em seguida, a foto.

RLS ligada. Pelo cliente autenticado: leitura e criação liberadas, atualização do próprio registro (`criado_por`) ou admin, exclusão só admin. As policies usam `(SELECT auth.uid())` e `(SELECT is_admin())`. A tela não escreve por esse caminho. A action usa service role, como os lotes de produção, e exige editar no módulo do setor. Quem tem editar cria, altera e remove qualquer perda daquele setor.

Índice por `etapa` e `data` para a listagem do período.

## A tela

Título conforme a rota: Perdas · Fermentação, Perdas · Forno ou Perdas · Embalagem.

O filtro de período tem início e fim. Abre em hoje e nos 6 dias anteriores, inclusive, no fuso de São Paulo. O operador pode trocar as duas datas. A busca só ocorre quando o início é anterior ou igual ao fim. A lista mostra as perdas daquela `etapa` no intervalo, data mais recente primeiro. No mesmo dia, a última lançada (`created_at`) fica primeiro.

Cada linha traz a data em `dd/MM`, o nome do turno, a quantidade em mono (`12 LT` ou `12,5 kg`; kg inteiro aparece sem casa, e as casas à direita zeradas somem), a miniatura da foto, a observação quando houver e o nome de quem lançou, no mesmo critério dos lotes de produção. Sem nome resolvido, a linha omite o autor. Na fermentação e no forno a linha também traz o produto. A miniatura abre a foto maior. Cada linha tem editar e remover.

Remover pede confirmação. O título é "Remover perda". O texto é "A perda e a foto serão apagadas." Os botões são Remover e Cancelar.

Nova perda e editar usam o mesmo formulário.

- Data, começando em hoje no fuso `America/Sao_Paulo`. Não aceita dia depois desse hoje.
- Turno, obrigatório, só turnos ativos do setor mapeado.
- Produto, só na fermentação e no forno. Busca pelo nome entre produtos ativos, a partir do primeiro caractere. Sem produto, não salva.
- Quantidade, latas inteiras ou kg conforme o setor. Kg aceita vírgula. Latas não aceitam casa decimal.
- Foto, obrigatória. Dá para tirar ou escolher da galeria. Uma foto. Na edição, a foto já salva conta. A troca só substitui ao salvar.
- Observação, opcional. Em branco grava nulo.

Setor inexistente, inativo ou duplicado tem precedência: o formulário mostra só o aviso de cadastro do setor. Com o setor certo e nenhum turno ativo, o aviso é o de turno. Nos dois casos o salvamento fica bloqueado e a lista do que já existe continua.

Depois de salvar, a lista recarrega. Dentro do período, criar avisa "Perda lançada." e editar avisa "Perda atualizada." Se a data do lote ficar fora do período filtrado, a linha não entra na lista e o aviso, nos dois casos, é "Perda salva. A data está fora do período filtrado."

## Fluxo

Abrir a tela confere o módulo em editar, carrega as perdas do período e os turnos ativos do setor. A busca de produto não carrega o catálogo inteiro na abertura.

Salvar valida no domínio antes de gravar. Na criação, e na edição quando a foto mudou, a foto sobe primeiro, com o id do lote já reservado e o tipo `perda`. A linha só é gravada depois que o Drive confirma. Se a gravação falha, a foto nova é apagada e o formulário continua aberto. Na edição sem troca de foto, a linha atualiza com a foto que já está salva. Na edição com troca, a foto antiga só sai do Drive depois da linha salva. Falha no envio da foto não grava a linha.

O servidor recusa o que a tela já bloqueia e o que mudar no meio do caminho: produto desativado, turno desativado ou de outro setor, produto enviado na embalagem, produto ausente na fermentação ou no forno, latas quebradas ou menores que 1, kg menor ou igual a zero ou com mais de 3 casas, observação acima de 500 caracteres, data futura, foto ausente.

Remover apaga a linha e depois a foto. Se o Drive falhar depois da linha sumir, a perda já foi removida. "Erro ao remover a perda." só aparece quando a linha continua lá.

## Mensagens

- Período invertido: `Período inválido.`
- Lista vazia: `Nenhuma perda neste período.`
- Setor mapeado inexistente ou inativo, ou mais de um ativo com o mesmo nome: `Cadastre o setor Produção em Pessoas para lançar perdas.` O nome no texto é Produção, Forno ou Embalagem, conforme a rota.
- Nenhum turno ativo: `Nenhum turno ativo neste setor.`
- Busca de produto sem resultado: `Nenhum produto encontrado.`
- Data futura: `A data não pode ser futura.`
- Foto ausente: `A foto é obrigatória.`
- Falha no upload: `Erro ao enviar a foto.`
- Falha ao gravar: `Erro ao salvar a perda.`
- Produto inativo ou ausente onde é obrigatório: `Escolha um produto ativo.`
- Produto enviado na embalagem: `Embalagem não leva produto.`
- Turno indisponível: `Turno indisponível.`
- Quantidade inválida: `Informe a quantidade.`
- Observação longa: `A observação passa de 500 caracteres.`
- Sucesso ao remover: `Perda removida.`

## Arquitetura

A página de cada rota só entrega a etapa. Uma tela cliente desenha filtro, lista e formulário. O domínio cobre o período padrão, o mapa etapa → nome do setor e a validação do lote. O repositório lê e grava `producao_perdas`. O serviço ordena upload, gravação e limpeza da foto. O upload existente de foto de produção passa a aceitar o tipo `perda`.

O menu ganha um nível a mais só nesses três itens: o grupo Produção continua, e Fermentação, Forno e Embalagem passam a ser grupos com os links Produção e Perdas. O cartão do Início desses três setores deixa de usar um único `href`.

## Testes

Domínio, sem banco e sem Drive:

- Período padrão: hoje e os 6 dias anteriores, em `America/Sao_Paulo`. Período invertido não busca.
- Data futura recusada. Latas só inteiras, no mínimo 1. Kg maior que zero, no máximo 3 casas.
- Fermentação e forno exigem produto ativo. Embalagem recusa produto.
- Observação em branco vira nulo. Acima de 500 caracteres recusa.
- Foto ausente recusa.
- Turno tem de estar ativo e pertencer ao setor do mapa. Turno de outro setor recusa.
- Dois setores ativos com o mesmo nome, ou setor inativo, não liberam o formulário.

Menu e rota, nos testes que já cobrem navegação e acesso:

- Fermentação, Forno e Embalagem têm Produção e Perdas, no menu e no Início.
- `/perdas/fermentacao` exige `interno_fermentacao` em editar. Forno e embalagem seguem o próprio módulo.
- Saídas e Etiquetas continuam link direto.
- `/realizado/...` continua abrindo a produção.

Serviço, com Drive e banco simulados:

- A linha só grava depois do upload. Se a gravação falha, a foto nova é apagada.
- Na edição com troca, a foto antiga só sai depois da linha salva. Sem troca, não há upload novo.
- Remover apaga a linha e depois a foto.

Na tela, a conferência é manual no tablet: filtrar os 7 dias, lançar uma perda de cada setor, editar, remover, e ver o submenu no menu e no Início.
