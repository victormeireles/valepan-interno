# Produção

Gerado a partir de `src/lib/api-docs`. Não edite este arquivo. Altere a ficha e rode `npm run docs:api`.

[Índice](./README.md)

## GET `/api/producao/embalagem/lote/[loteId]`

Lê um lote de embalagem.

**Autenticação.** Módulo Embalagem, nível ler (o mapa pede editar; GET e HEAD exigem só ler).

**Entrada.** Id do lote no caminho. Sem corpo.

**Resposta.** JSON do lote.

**Erros.** 400 id inválido. 404 lote inexistente. 500.

## PUT `/api/producao/embalagem/lote/[loteId]`

Atualiza quantidades e observação de um lote de embalagem.

**Autenticação.** Módulo Embalagem, nível editar.

**Entrada.** JSON com caixas, pacotes, unidades, kg e observação. Valores negativos são recusados.

**Resposta.** JSON com message e insumoConsumo.

**Erros.** 400 id inválido, quantidade negativa ou erro de estoque. 500.

## PATCH `/api/producao/embalagem/lote/[loteId]`

Atualiza só as fotos de um lote de embalagem.

**Autenticação.** Módulo Embalagem, nível editar.

**Entrada.** JSON EmbalagemLoteFotos.

**Resposta.** JSON { message: Fotos sincronizadas }.

**Erros.** 400 id inválido. 500.

## DELETE `/api/producao/embalagem/lote/[loteId]`

Remove um lote de embalagem e desfaz o efeito no estoque.

**Autenticação.** Módulo Embalagem, nível editar.

**Entrada.** Id do lote no caminho. Sem corpo.

**Resposta.** JSON { message: Lote excluído com sucesso }. 400 quando o estoque recusa.

**Erros.** 400 id inválido ou regra de estoque. 500.

## POST `/api/producao/embalagem/pedido/[pedidoEmbalagemId]/lote`

Lança um lote embalado no pedido, movimenta estoque e pode avisar no WhatsApp.

**Autenticação.** Módulo Embalagem, nível editar.

**Entrada.** JSON com turno e quantidades caixas, pacotes, unidades e kg. Opcionais: obsEmbalagem, fotos de pacote, etiqueta e pallet, destinoConfirmado e somenteVerificar.

**Resposta.** JSON com message, loteId e insumoConsumo, ou { seguir: true } quando somenteVerificar não acha ordem antiga.

**Erros.** 400 turno ausente, quantidade negativa, cliente ou produto inexistente, ou erro de estoque com a etapa já aberta. 404 pedido inexistente. 409 code ordem-anterior com cartoes. 400 Não deu para reabrir. 500 A etapa reabriu, mas o lote não entrou, também se o estoque falhar depois e o lote for compensado. 500.

## POST `/api/producao/embalagem/pedido/[pedidoEmbalagemId]/reabrir`

Reabre a embalagem de um pedido já encerrado.

**Autenticação.** Módulo Embalagem, nível editar.

**Entrada.** Id do pedido no caminho. Sem corpo.

**Resposta.** JSON com message Embalagem reaberta com sucesso.

**Erros.** 404 pedido não encontrado. 400 etapa já está aberta. 500.

## GET `/api/producao/fermentacao/lote/[loteId]`

Lê um lote de fermentação e a ordem ligada a ele.

**Autenticação.** Módulo Fermentação, nível ler (o mapa pede editar; GET e HEAD exigem só ler).

**Entrada.** Id do lote no caminho. Sem corpo.

**Resposta.** JSON com loteId, ordemProducaoId e data (quantidades do lote, do pedido e fotos).

**Erros.** 400 id inválido. 404 lote ou ordem inexistente. 500.

## PUT `/api/producao/fermentacao/lote/[loteId]`

Atualiza quantidades e fotos de um lote de fermentação.

**Autenticação.** Módulo Fermentação, nível editar.

**Entrada.** JSON com turno (número cadastrado), assadeiras, unidades e fotos opcionais (fotoUrl, fotoId, fotoUploadedAt). continuaProduzindo é opcional.

**Resposta.** JSON com message, loteId e insumoConsumo.

**Erros.** 400 id inválido ou quantidade negativa. 404 lote inexistente. 500.

## DELETE `/api/producao/fermentacao/lote/[loteId]`

Remove um lote de fermentação.

**Autenticação.** Módulo Fermentação, nível editar.

**Entrada.** Id do lote no caminho. Sem corpo.

**Resposta.** JSON com message e insumoConsumo.

**Erros.** 400 id inválido ou regra de negócio da etapa. 500.

## POST `/api/producao/fermentacao/ordem/[ordemId]/lote`

Abre um lote de fermentação na ordem e avisa a etapa.

**Autenticação.** Módulo Fermentação, nível editar.

**Entrada.** JSON com turno (número cadastrado), assadeiras, unidades e fotos opcionais (fotoUrl, fotoId, fotoUploadedAt). continuaProduzindo é opcional.

**Resposta.** JSON com message, loteId e insumoConsumo.

**Erros.** 400 turno ausente, quantidade negativa ou turno não cadastrado. 404 ordem inexistente. 500.

## POST `/api/producao/fermentacao/ordem/[ordemId]/reabrir`

Reabre a fermentação de uma ordem já encerrada.

**Autenticação.** Módulo Fermentação, nível editar.

**Entrada.** Id da ordem no caminho. Sem corpo.

**Resposta.** JSON com message Fermentação reaberta com sucesso.

**Erros.** 404 ordem não encontrada. 400 etapa já está aberta. 500.

## GET `/api/producao/forno/lote/[loteId]`

Lê um lote de forno e a ordem ligada a ele.

**Autenticação.** Módulo Forno, nível ler (o mapa pede editar; GET e HEAD exigem só ler).

**Entrada.** Id do lote no caminho. Sem corpo.

**Resposta.** JSON com loteId, ordemProducaoId e data (quantidades do lote, do pedido e fotos).

**Erros.** 400 id inválido. 404 lote ou ordem inexistente. 500.

## PUT `/api/producao/forno/lote/[loteId]`

Atualiza quantidades e fotos de um lote de forno.

**Autenticação.** Módulo Forno, nível editar.

**Entrada.** JSON com turno (número cadastrado), assadeiras, unidades e fotos opcionais (fotoUrl, fotoId, fotoUploadedAt). continuaProduzindo é opcional.

**Resposta.** JSON com message e insumoConsumo.

**Erros.** 400 id inválido ou quantidade negativa. 404 lote inexistente. 500.

## DELETE `/api/producao/forno/lote/[loteId]`

Remove um lote de forno.

**Autenticação.** Módulo Forno, nível editar.

**Entrada.** Id do lote no caminho. Sem corpo.

**Resposta.** JSON com message e insumoConsumo.

**Erros.** 400 id inválido ou regra de negócio da etapa. 500.

## POST `/api/producao/forno/ordem/[ordemId]/lote`

Abre um lote de forno na ordem e avisa a etapa.

**Autenticação.** Módulo Forno, nível editar.

**Entrada.** JSON com turno (número cadastrado), assadeiras, unidades e fotos opcionais (fotoUrl, fotoId, fotoUploadedAt). continuaProduzindo é opcional. Opcionais destinoConfirmado e somenteVerificar.

**Resposta.** Lote criado com message, loteId e insumoConsumo, ou { seguir: true } quando somenteVerificar não acha ordem antiga.

**Erros.** 400 turno ausente, quantidade negativa ou turno não cadastrado. 404 ordem inexistente. 409 code ordem-anterior com cartoes. 400 Não deu para reabrir. 500 A etapa reabriu, mas o lote não entrou. 500.

## POST `/api/producao/forno/ordem/[ordemId]/reabrir`

Reabre o forno de uma ordem já encerrada.

**Autenticação.** Módulo Forno, nível editar.

**Entrada.** Id da ordem no caminho. Sem corpo.

**Resposta.** JSON com message Forno reaberto com sucesso.

**Erros.** 404 ordem não encontrada. 400 etapa já está aberta. 500.
