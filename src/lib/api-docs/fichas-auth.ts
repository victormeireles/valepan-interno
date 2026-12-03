import type { ApiRotaFicha } from './api-rota-ficha';

const QR = 'Limite por IP. Acima do limite responde 429 com error TooManyRequests.';

export const FICHAS_AUTH: ApiRotaFicha[] = [
  {
    area: 'auth',
    metodo: 'GET',
    caminho: '/api/auth/[...nextauth]',
    resumo: 'Leitura de sessão e callbacks do Auth.js (senha, código de e-mail e QR).',
    entrada: 'Contrato do Auth.js. Esta aplicação não define um corpo próprio.',
    resposta: 'Redirecionamento ou JSON do provedor de autenticação.',
    erros: 'Os do Auth.js, conforme o provedor usado no login.',
    autenticacaoExtra: 'O Auth.js valida a credencial, o código ou a aprovação do QR.',
  },
  {
    area: 'auth',
    metodo: 'POST',
    caminho: '/api/auth/[...nextauth]',
    resumo: 'Inicia ou conclui o login pelo Auth.js.',
    entrada: 'Contrato do Auth.js (credenciais, código de e-mail ou token do QR).',
    resposta: 'Redirecionamento ou JSON do provedor de autenticação.',
    erros: 'Os do Auth.js, conforme o provedor usado no login.',
    autenticacaoExtra: 'O Auth.js valida a credencial, o código ou a aprovação do QR.',
  },
  {
    area: 'auth',
    metodo: 'POST',
    caminho: '/api/auth/qr/create',
    resumo: 'Cria um pedido de login por QR para a TV aprovar no celular.',
    entrada: 'Sem corpo. O IP do cliente entra no limite de criação.',
    resposta: 'JSON com id, expiresAt e approveUrl.',
    erros: '429 TooManyRequests. 500 CreateFailed.',
    autenticacaoExtra: QR,
  },
  {
    area: 'auth',
    metodo: 'GET',
    caminho: '/api/auth/qr/status',
    resumo: 'A TV consulta se o QR já foi aprovado.',
    entrada: 'Query id, UUID do pedido criado em /api/auth/qr/create.',
    resposta: 'JSON do estado do pedido, vindo de LoginQrRequestManager.pollForTv.',
    erros: '400 InvalidId. 429 TooManyRequests. 500 StatusFailed.',
    autenticacaoExtra: QR,
  },
  {
    area: 'auth',
    metodo: 'GET',
    caminho: '/api/health',
    resumo: 'Confere se o deployment está no ar, sem expor segredos.',
    entrada: 'Sem parâmetros.',
    resposta: 'JSON com ok, timestamp e flags booleanas de credenciais Google e Supabase.',
    erros: 'Sem tratamento de negócio. Falha de infra vira erro do runtime.',
  },
];
