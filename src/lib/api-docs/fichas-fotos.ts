import type { ApiRotaFicha } from './api-rota-ficha';

export const FICHAS_FOTOS: ApiRotaFicha[] = [
  {
    area: 'fotos',
    metodo: 'POST',
    caminho: '/api/upload/photo',
    resumo: 'Sobe uma foto de produção ou de saída para o Google Drive.',
    entrada:
      'FormData com photo (imagem), process e photoType (pacote, etiqueta, pallet, forno, fermentacao, saida ou perda). Embalagem, fermentação, forno e perdas exigem loteId. Os demais exigem rowId.',
    resposta: 'JSON com o id e a URL da foto gravada.',
    erros: '400 arquivo, processo, tipo ou id ausentes, ou arquivo que não é imagem. 500.',
  },
  {
    area: 'fotos',
    metodo: 'POST',
    caminho: '/api/upload/producao-photo',
    resumo: 'Sobe a foto de uma etapa ligada à ordem de produção.',
    entrada:
      'FormData com photo (imagem), etapa (massa, fermentacao, forno ou embalagem) e ordemProducaoId.',
    resposta: 'JSON com o id e a URL da foto.',
    erros: '400 foto, etapa, ordem ou tipo de arquivo inválidos. 500.',
  },
  {
    area: 'fotos',
    metodo: 'GET',
    caminho: '/api/photo/[rowId]',
    resumo: 'Lê os metadados da foto de uma saída.',
    entrada: 'Id da saída no caminho. Query process e type obrigatórias.',
    resposta: 'JSON dos metadados da foto.',
    erros: '400 process, type ou id inválidos. 500.',
  },
  {
    area: 'fotos',
    metodo: 'DELETE',
    caminho: '/api/photo/[rowId]',
    resumo: 'Remove a foto de uma saída.',
    entrada: 'Id da saída no caminho. Query process e type obrigatórias.',
    resposta: 'JSON de confirmação da remoção.',
    erros: '400 process, type ou id inválidos. 500.',
  },
  {
    area: 'fotos',
    metodo: 'GET',
    caminho: '/api/photo/raw/[photoId]',
    resumo: 'Devolve os bytes da foto do Drive para usar em imagem. Não altera o arquivo.',
    entrada: 'Id da foto no caminho. Precisa casar com letras, números, _ ou -, com ao menos 10 caracteres.',
    resposta: 'Corpo binário com Content-Type do Drive e cache privado de 5 minutos.',
    erros: '400 id inválido. 404 foto inexistente ou ilegível.',
  },
  {
    area: 'fotos',
    metodo: 'POST',
    caminho: '/api/photo/cleanup',
    resumo: 'Apaga do Drive as fotos mais antigas que a janela informada e limpa a referência nos lotes.',
    entrada: 'JSON { daysToKeep }, padrão 30. Apaga o que for anterior a hoje menos esses dias.',
    resposta: 'JSON com success, message, deletedCount, clearedLoteFields e errors quando alguma exclusão falha.',
    erros: '500.',
  },
];
