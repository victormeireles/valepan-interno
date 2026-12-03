import type { ApiRotaFicha } from './api-rota-ficha';

const PRODUTOS_COM_UNIDADE =
  'JSON com options (nomes) e productsWithUnits (produto e unidade).';

export const FICHAS_CONSULTA: ApiRotaFicha[] = [
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/options/embalagem',
    resumo: 'Opções do formulário de embalagem e do modal de ordens.',
    entrada: 'Query type: clientes (nomes dos tipos de estoque) ou produtos.',
    resposta: 'Para clientes, { options }. Para produtos, options e productsWithUnits.',
    erros: '400 type inválido. 500.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/options/forno',
    resumo: 'Lista produtos para o formulário do forno.',
    entrada: 'Query type=produtos.',
    resposta: PRODUTOS_COM_UNIDADE,
    erros: '400 type inválido. 500.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/options/saidas',
    resumo: 'Lista clientes ativos ou produtos para o formulário de saídas.',
    entrada: 'Query type: clientes ou produtos.',
    resposta: 'Para clientes, { options }. Para produtos, options e productsWithUnits.',
    erros: '400 type inválido. 500.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/options/generic',
    resumo: 'Lista opções de uma tabela permitida, para selects do app.',
    entrada:
      'Query table, labelField (padrão nome), valueField (padrão id) e extraFields separado por vírgula. A tabela precisa estar na allowlist.',
    resposta: 'JSON { options: [{ label, value, meta? }] }. Produtos e insumos podem trazer a unidade no meta.',
    erros: '401 sem sessão. 403 tabela ou campo fora da allowlist. 500.',
    autenticacaoExtra:
      'Além do middleware, a rota confere a sessão e a allowlist. Sem sessão responde 401; tabela proibida, 403.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/produtos/[nomeProduto]',
    resumo: 'Lê cadastro de produto pelo nome, para etiqueta e conversão.',
    entrada: 'Nome do produto no caminho, com encode de URL.',
    resposta:
      'JSON { produto } com id, nome, unidade, codigo, codigoBarras, unPorCaixa, unPorPacote e pesoLiquido.',
    erros: '400 nome vazio. 404 produto inexistente. 500.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/produtos/[nomeProduto]/assadeiras',
    resumo: 'Lista as assadeiras efetivas de um produto, por nome ou por id.',
    entrada: 'Nome ou UUID do produto no caminho.',
    resposta: 'JSON { assadeiras } com id, nome, unidadesPorAssadeiraEfetiva e origem.',
    erros: '400 referência vazia. 404 produto inexistente. 500.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/produtos/[nomeProduto]/conversao',
    resumo: 'Devolve unidades por caixa e unidades por assadeira do produto.',
    entrada: 'Nome do produto no caminho.',
    resposta: 'JSON com box_units e unidades_assadeiras. Campos ausentes vêm null.',
    erros: '400 nome vazio. 404 produto inexistente. 500.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/clientes/flags-etiqueta',
    resumo: 'Diz se a etiqueta do cliente leva validade ou texto de congelado.',
    entrada: 'Query cliente, nome fantasia ou código numérico do ERP. Vazio devolve as duas flags false.',
    resposta: 'JSON com tem_validade_congelado e tem_texto_congelado. Cliente desconhecido também devolve false.',
    erros: 'Falha de consulta devolve as duas flags false, sem status de erro.',
  },
  {
    area: 'consulta',
    metodo: 'GET',
    caminho: '/api/etiquetas/fila',
    resumo: 'Fila de etiquetas de um dia, entre pendentes e já geradas.',
    entrada: 'Query date em YYYY-MM-DD.',
    resposta: 'JSON da fila da data.',
    erros: '400 date inválida. 500.',
  },
  {
    area: 'consulta',
    metodo: 'POST',
    caminho: '/api/etiquetas/registrar',
    resumo: 'Marca uma etiqueta como gerada, no modo pedido ou manual.',
    entrada:
      'JSON com produtoId, tipoEstoqueId, dataFabricacao (YYYY-MM-DD) e modo (pedido ou manual). ordemProducaoId é obrigatório no modo pedido.',
    resposta: 'JSON { ok: true }.',
    erros: '400 payload, ids, data ou modo inválidos. 500.',
  },
  {
    area: 'consulta',
    metodo: 'POST',
    caminho: '/api/etiqueta/gerar',
    resumo: 'Gera o HTML de uma etiqueta a partir do produto e do lote.',
    entrada:
      'JSON com dataFabricacao (data de lote válida), lote (inteiro positivo) e produtoId ou produto. Opcionais: nomeEtiqueta e diasValidade (1 a 365).',
    resposta: 'JSON { html }.',
    erros: '400 corpo inválido. 404 produto não encontrado. 500.',
  },
];
