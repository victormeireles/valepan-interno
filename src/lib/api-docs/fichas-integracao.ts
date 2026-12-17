import type { ApiRotaFicha } from './api-rota-ficha';

const CHAVE_API =
  'Exige API key em Authorization: Bearer ou no header X-API-Key. Sem chave válida responde 401.';

export const FICHAS_INTEGRACAO: ApiRotaFicha[] = [
  {
    area: 'integracao',
    metodo: 'GET',
    caminho: '/api/cron/controle-mofo-clima',
    resumo: 'Preenche o clima de Resende nos dias vazios da janela e avisa se o tempo10 falhar.',
    entrada: 'Header Authorization: Bearer com o valor de CRON_SECRET. Sem corpo.',
    resposta: 'JSON com success, gravados e email.',
    erros: '401 quando o segredo falta ou não confere.',
    autenticacaoExtra:
      'Exige Authorization: Bearer igual a CRON_SECRET. Sem o segredo configurado também responde 401.',
  },
  {
    area: 'integracao',
    metodo: 'GET',
    caminho: '/api/cron/pessoas-ponto-sync',
    resumo: 'Lê cadastro e batidas do RHiD desde anteontem, recalcula a presença pelo turno e lança falta pendente de quem passou duas horas sem entrada.',
    entrada: 'Header Authorization: Bearer com o valor de CRON_SECRET. Sem corpo.',
    resposta: 'JSON com success, vinculadosNovos, batidas, presencas e faltas (lancadas e canceladas).',
    erros: '401 quando o segredo falta ou não confere. 500 quando o RHiD ou a gravação falha.',
    autenticacaoExtra:
      'Exige Authorization: Bearer igual a CRON_SECRET. Sem o segredo configurado também responde 401.',
  },
  {
    area: 'integracao',
    metodo: 'GET',
    caminho: '/api/cron/processar-recebimentos-omie',
    resumo: 'Processa até 20 recebimentos Omie que ainda estão pendentes.',
    entrada: 'Header Authorization: Bearer com o valor de CRON_SECRET. Sem corpo.',
    resposta: 'JSON com success e o resultado de processarPendentes.',
    erros: '401 quando o segredo falta ou não confere.',
    autenticacaoExtra:
      'Exige Authorization: Bearer igual a CRON_SECRET. Sem o segredo configurado também responde 401.',
  },
  {
    area: 'integracao',
    metodo: 'GET',
    caminho: '/api/webhooks/omie/recebimento',
    resumo: 'Sonda se o endpoint de recebimento da Omie está publicado.',
    entrada: 'Sem parâmetros.',
    resposta: 'JSON com ok, endpoint omie-recebimento e topic RecebimentoProduto.Concluido.',
    erros: 'Sem tratamento de negócio.',
  },
  {
    area: 'integracao',
    metodo: 'POST',
    caminho: '/api/webhooks/omie/recebimento',
    resumo: 'Recebe o webhook de produto recebido na Omie e grava o evento.',
    entrada:
      'JSON OmieWebhookPayload. Só o tópico RecebimentoProduto.Concluido é aceito. appKey identifica a empresa.',
    resposta:
      'JSON success. ignored com reason quando o tópico não interessa. duplicate quando o messageId já existe. eventoId quando grava.',
    erros: '400 sem appKey. 404 se a empresa não existe. 500 para falha inesperada.',
    autenticacaoExtra:
      'Não há segredo no header. A empresa é reconhecida pelo appKey do payload.',
  },
  {
    area: 'integracao',
    metodo: 'POST',
    caminho: '/api/public/estoque/lotes',
    resumo:
      'Consulta somente leitura dos lotes de estoque de um produto, agrupados por data de fabricação.',
    entrada:
      'JSON { produto }. O texto é o mesmo de POST /api/public/saidas. Não recebe data de fabricação e não altera saldo.',
    resposta:
      '200 com success, produto, encontrado e lotes (dataFabricacao YYYY-MM-DD e quantidade). Datas da mais antiga para a mais nova. Inexistente: encontrado false e lotes vazios. Sem saldo positivo datado: encontrado true e lotes vazios.',
    erros: '401 sem API key. 400 produto vazio. 500 falha interna.',
    autenticacaoExtra: CHAVE_API,
  },
  {
    area: 'integracao',
    metodo: 'POST',
    caminho: '/api/public/saidas',
    resumo: 'Sistema externo registra uma saída, debita o estoque e pode avisar no WhatsApp.',
    entrada:
      'JSON com data (YYYY-MM-DD), cliente, produto e meta (caixas, pacotes, unidades ou kg, ao menos um > 0). Opcionais: observacao, skipNotification, fotoUrl, fotoId, dataFabricacao e numeroLote.',
    resposta: '201 com success, message e data (id, data, cliente, produto, quantidade).',
    erros: '401 sem API key. 400 para data, cliente, produto, quantidade ou lote inválidos. 500.',
    autenticacaoExtra: `${CHAVE_API} Exemplos longos em docs/API_SAIDAS.md.`,
  },
  {
    area: 'integracao',
    metodo: 'DELETE',
    caminho: '/api/public/saidas/delete',
    resumo: 'Estorna uma saída encontrada por data, cliente, produto e quantidade.',
    entrada:
      'JSON com data, cliente, produto e quantidade. dataFabricacao é opcional e, se vier, precisa ser uma data de lote válida.',
    resposta: '200 com success, message e data (id, cliente, produto, data, estoqueCreditado).',
    erros: '401 sem API key. 400 dado inválido. 404 nenhuma saída. 409 mais de uma saída. 500.',
    autenticacaoExtra: CHAVE_API,
  },
  {
    area: 'integracao',
    metodo: 'POST',
    caminho: '/api/public/sugestoes/identificar',
    resumo: 'Identifica um colaborador ativo pelo CPF antes de enviar uma sugestão.',
    entrada: 'JSON { cpf }. O IP entra no limite de tentativas.',
    resposta: '200 com nome e token, ou mensagem para procurar o RH quando o CPF não identifica.',
    erros: '400 CPF inválido ou JSON ilegível. 429 muitas tentativas. 500 falha na consulta.',
    autenticacaoExtra: 'Pública, com limite por IP. O token devolvido autoriza o envio.',
  },
  {
    area: 'integracao',
    metodo: 'POST',
    caminho: '/api/public/sugestoes',
    resumo: 'Registra uma sugestão de melhoria enviada por um colaborador identificado.',
    entrada: 'FormData com token, tema, texto e foto opcional.',
    resposta: '200 com mensagem de sugestão enviada.',
    erros: '401 token expirado. 400 tema, texto ou foto inválidos. 429 muitas tentativas. 500.',
    autenticacaoExtra: 'Pública, com limite por IP. O token vem de /api/public/sugestoes/identificar.',
  },
];
