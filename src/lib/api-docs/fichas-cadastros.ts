import type { ApiRotaFicha } from './api-rota-ficha';

const PESSOAS =
  'A rota exige o módulo Pessoas em JSON: 401 sem sessão, 403 sem o módulo.';

export const FICHAS_CADASTROS: ApiRotaFicha[] = [
  {
    area: 'cadastros',
    metodo: 'GET',
    caminho: '/api/pessoas/faltas/anexo/url',
    resumo: 'Gera a URL assinada do anexo de uma falta.',
    entrada: 'Query faltaId, UUID.',
    resposta: 'JSON { signedUrl }.',
    erros: '400 id inválido. 404 anexo inexistente. 401 ou 403 de permissão.',
    autenticacaoExtra: `${PESSOAS} Nesta leitura o nível é ler.`,
  },
  {
    area: 'cadastros',
    metodo: 'POST',
    caminho: '/api/pessoas/faltas/anexo',
    resumo: 'Anexa um arquivo a uma falta.',
    entrada: 'FormData com photo e faltaId (UUID).',
    resposta: 'JSON do anexo gravado.',
    erros: '400 arquivo ou id inválidos. 401 ou 403 de permissão.',
    autenticacaoExtra: `${PESSOAS} Anexar exige nível editar.`,
  },
  {
    area: 'cadastros',
    metodo: 'DELETE',
    caminho: '/api/pessoas/faltas/anexo',
    resumo: 'Remove o anexo de uma falta.',
    entrada: 'JSON { faltaId } com UUID.',
    resposta: 'JSON { ok: true }.',
    erros: '400 id inválido. 401 ou 403 de permissão.',
    autenticacaoExtra: `${PESSOAS} Remover exige nível editar.`,
  },
  {
    area: 'cadastros',
    metodo: 'GET',
    caminho: '/api/config/operacao',
    resumo: 'Lê turnos e tempos da operação.',
    entrada: 'Sem parâmetros.',
    resposta: 'JSON do snapshot de configuração.',
    erros: '500.',
  },
  {
    area: 'cadastros',
    metodo: 'PATCH',
    caminho: '/api/config/operacao',
    resumo: 'Atualiza turnos e tempos e recalcula estimativas das datas ainda abertas.',
    entrada: 'JSON com turnos (array) e tempos inteiros (médios em minutos, máximos em horas).',
    resposta: 'JSON do snapshot gravado.',
    erros: '400 body inválido ou turnos que se sobrepõem. 500.',
  },
  {
    area: 'cadastros',
    metodo: 'GET',
    caminho: '/api/config/whatsapp',
    resumo: 'Lê quais etapas avisam no WhatsApp e se a instância Z-API está conectada.',
    entrada: 'Sem parâmetros.',
    resposta: 'JSON com embalagem, fermentacao, forno, saidas, updatedAt e zapiConnected.',
    erros: '500.',
  },
  {
    area: 'cadastros',
    metodo: 'PATCH',
    caminho: '/api/config/whatsapp',
    resumo: 'Liga ou desliga o aviso de WhatsApp por etapa.',
    entrada: 'JSON com ao menos um boolean entre embalagem, fermentacao, forno e saidas.',
    resposta: 'JSON da configuração gravada, no mesmo formato do GET.',
    erros: '400 body inválido. 500.',
  },
  {
    area: 'cadastros',
    metodo: 'POST',
    caminho: '/api/reclamacoes/foto',
    resumo: 'Anexa uma foto a uma reclamação. O limite é 10 fotos.',
    entrada: 'FormData com photo e reclamacaoId.',
    resposta: 'JSON com id, path, storagePath, ordem e signedUrl.',
    erros: '400 foto inválida ou limite de 10. 401 sem sessão. 403 sem o módulo. 500.',
    autenticacaoExtra:
      'A rota responde 401 ou 403 em JSON quando falta sessão ou o módulo Reclamações no nível editar.',
  },
];
