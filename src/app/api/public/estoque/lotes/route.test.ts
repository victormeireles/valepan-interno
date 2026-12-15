import { beforeEach, describe, expect, it, vi } from 'vitest';

const consultarMock = vi.fn();
const validateRequestMock = vi.fn(() => true);

vi.mock('@/lib/services/api-key-auth-service', () => ({
  apiKeyAuthService: { validateRequest: () => validateRequestMock() },
}));

vi.mock('@/lib/services/estoque-lotes-publicos-service', () => ({
  estoqueLotesPublicosService: {
    consultar: (...args: unknown[]) => consultarMock(...args),
  },
}));

function post(body: unknown, headers?: HeadersInit) {
  return new Request('http://localhost/api/public/estoque/lotes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('POST /api/public/estoque/lotes', () => {
  beforeEach(() => {
    consultarMock.mockReset();
    validateRequestMock.mockReset();
    validateRequestMock.mockReturnValue(true);
    consultarMock.mockResolvedValue({
      produto: 'Pão Francês',
      encontrado: true,
      lotes: [
        {
          dataFabricacao: '2026-12-10',
          quantidade: { caixas: 12, pacotes: 0, unidades: 0, kg: 0 },
        },
      ],
    });
  });

  it('devolve 200 com os lotes e não encaminha data de fabricação', async () => {
    const { POST } = await import('./route');
    const res = await POST(post(
      { produto: 'Pão Francês', dataFabricacao: '2026-01-01' },
      { Authorization: 'Bearer chave' },
    ));

    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      success: true,
      produto: 'Pão Francês',
      encontrado: true,
      lotes: [
        {
          dataFabricacao: '2026-12-10',
          quantidade: { caixas: 12, pacotes: 0, unidades: 0, kg: 0 },
        },
      ],
    });
    expect(consultarMock).toHaveBeenCalledWith('Pão Francês');
  });

  it.each(['', '   ', null])('recusa produto vazio (%s)', async (produto) => {
    const { POST } = await import('./route');
    const res = await POST(post({ produto }, { 'X-API-Key': 'chave' }));

    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({ error: 'Produto é obrigatório' });
    expect(consultarMock).not.toHaveBeenCalled();
  });

  it('recusa API key inválida com a mesma mensagem das saídas', async () => {
    validateRequestMock.mockReturnValue(false);
    const { POST } = await import('./route');
    const res = await POST(post({ produto: 'Pão Francês' }));

    expect(res.status).toBe(401);
    await expect(res.json()).resolves.toEqual({
      error: 'Não autorizado. Forneça uma API key válida no header Authorization ou X-API-Key',
    });
    expect(consultarMock).not.toHaveBeenCalled();
  });

  it('devolve 500 com a mensagem da falha interna', async () => {
    consultarMock.mockRejectedValue(new Error('Erro ao listar lotes do estoque: timeout'));
    const { POST } = await import('./route');
    const res = await POST(post({ produto: 'Pão Francês' }, { 'X-API-Key': 'chave' }));

    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({
      error: 'Erro ao listar lotes do estoque: timeout',
    });
  });

  it('repetir a consulta devolve o mesmo corpo', async () => {
    const { POST } = await import('./route');
    const corpo = { produto: 'Pão Francês' };
    const headers = { 'X-API-Key': 'chave' };
    const primeira = await POST(post(corpo, headers));
    const segunda = await POST(post(corpo, headers));

    expect(segunda.status).toBe(primeira.status);
    expect(await segunda.json()).toEqual(await primeira.json());
    expect(consultarMock).toHaveBeenCalledTimes(2);
  });
});
