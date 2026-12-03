import type { ApiRotaFicha } from './api-rota-ficha';

export const FICHAS_ESTOQUE: ApiRotaFicha[] = [
  {
    area: 'estoque',
    metodo: 'PATCH',
    caminho: '/api/estoque/item',
    resumo: 'Define a quantidade absoluta de um item de estoque (ajuste manual).',
    entrada:
      'JSON com cliente, produto e quantidade (caixas, pacotes, unidades e kg, números >= 0). O usuário da sessão fica como autor.',
    resposta: 'JSON { data } com o registro atualizado.',
    erros: '400 payload, cliente, produto ou quantidade inválidos. 500.',
  },
  {
    area: 'estoque',
    metodo: 'GET',
    caminho: '/api/estoque/movimentos',
    resumo: 'Lista movimentos de estoque filtrados.',
    entrada:
      'Query opcional: origem (embalagem, saida ou ajuste_manual), tipoEstoqueId, produtoId, de, ate e limit (padrão 100). Origem fora da lista é ignorada.',
    resposta: 'JSON { data } com os movimentos.',
    erros: '500.',
  },
  {
    area: 'estoque',
    metodo: 'POST',
    caminho: '/api/insumos/pendencias/sugerir',
    resumo: 'Gera sugestões para vincular produtos da Omie a insumos cadastrados.',
    entrada: 'Sem corpo.',
    resposta: 'JSON com as sugestões geradas.',
    erros: '500.',
  },
  {
    area: 'estoque',
    metodo: 'POST',
    caminho: '/api/insumos/pendencias/aplicar-lote',
    resumo: 'Aplica um lote de vínculos ou de ignorados nas pendências de insumo.',
    entrada:
      'JSON { itens }. Cada item tem empresaId, omieIdProduto, acao (vincular ou ignorar) e pendenciaIds. Vincular pode trazer insumoId e fatorConversao.',
    resposta: 'JSON do resultado da aplicação. Revalida as telas de estoque e mapeamento.',
    erros: '400 nenhum item válido. 500.',
  },
];
