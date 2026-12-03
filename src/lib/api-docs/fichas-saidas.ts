import type { ApiRotaFicha } from './api-rota-ficha';

const META =
  'meta com caixas, pacotes, unidades e kg; ao menos um valor > 0.';

export const FICHAS_SAIDAS: ApiRotaFicha[] = [
  {
    area: 'saidas',
    metodo: 'POST',
    caminho: '/api/producao/saidas',
    resumo: 'Registra uma saída pelo app interno e debita o estoque.',
    entrada: `JSON com data (YYYY-MM-DD), cliente, produto e ${META} Opcionais: observacao, skipNotification, fotoUrl, fotoId.`,
    resposta: 'JSON com message e id.',
    erros: '400 data, cliente, produto ou quantidade inválidos. 500.',
  },
  {
    area: 'saidas',
    metodo: 'GET',
    caminho: '/api/producao/saidas/[rowId]',
    resumo: 'Lê uma saída pelo id do movimento.',
    entrada: 'Id no caminho. Sem corpo.',
    resposta: 'JSON da saída.',
    erros: '400 id inválido. 404 saída inexistente. 500.',
  },
  {
    area: 'saidas',
    metodo: 'PUT',
    caminho: '/api/producao/saidas/[rowId]',
    resumo: 'Grava o realizado de uma saída e pode anexar foto.',
    entrada:
      'JSON com realizado (caixas, pacotes, unidades, kg, todos >= 0). Opcionais: fotoUrl, fotoId e quantidadeInicial.',
    resposta: 'JSON { message: Saída atualizada com sucesso }.',
    erros: '400 id ou quantidade inválidos. 404 saída inexistente. 500.',
  },
  {
    area: 'saidas',
    metodo: 'POST',
    caminho: '/api/producao/saidas/[rowId]/partial',
    resumo: 'Lança uma entrega parcial e ajusta o saldo da saída original.',
    entrada: 'JSON com caixas, pacotes, unidades e kg do que saiu agora. Valores negativos são recusados.',
    resposta: 'JSON com message, novaLinhaRowId, linhaOriginal e novaLinha.',
    erros: '400 id inválido, quantidade negativa ou parcial acima do saldo. 404 saída inexistente. 500.',
  },
  {
    area: 'saidas',
    metodo: 'POST',
    caminho: '/api/submit/saidas',
    resumo: 'Grava várias metas de saída do mesmo cliente e da mesma data.',
    entrada:
      'JSON com data (YYYY-MM-DD), cliente, observacao opcional e itens. Cada item tem produto e meta com ao menos uma quantidade > 0.',
    resposta: 'JSON { message: Saídas registradas com sucesso }.',
    erros: '400 data, cliente, itens ou quantidade inválidos. 500.',
  },
  {
    area: 'saidas',
    metodo: 'GET',
    caminho: '/api/saidas/edit/[rowId]',
    resumo: 'Carrega a meta de uma saída para edição.',
    entrada: 'Id no caminho. Sem corpo.',
    resposta: 'JSON da meta (data, cliente, produto, quantidades, observação).',
    erros: '400 id inválido. 404 saída inexistente. 500.',
  },
  {
    area: 'saidas',
    metodo: 'PUT',
    caminho: '/api/saidas/edit/[rowId]',
    resumo: 'Substitui a meta de uma saída.',
    entrada: `JSON com data, cliente, produto, ${META} observacao é opcional.`,
    resposta: 'JSON { message: Meta atualizada com sucesso }.',
    erros: '400 id, data, cliente, produto ou quantidade inválidos. 500.',
  },
  {
    area: 'saidas',
    metodo: 'DELETE',
    caminho: '/api/saidas/delete/[rowId]',
    resumo: 'Exclui uma saída e devolve a quantidade ao estoque.',
    entrada: 'Id no caminho. Sem corpo.',
    resposta: 'JSON { message: Saída removida com sucesso }.',
    erros: '400 id inválido. 404 saída inexistente. 500.',
  },
];
