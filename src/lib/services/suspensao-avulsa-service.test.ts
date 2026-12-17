import { describe, expect, it, vi } from 'vitest';
import { SuspensaoAvulsaService } from './suspensao-avulsa-service';

const pessoa = { id: 'p1', nome: 'Ana', setor_id: 's1', turno_id: null };
const pedido = { dias: 2, inicio: '2026-11-27' };

function cenario(classificacao?: string) {
  const ocupantes = classificacao
    ? [{ id: 'f28', data: '2026-11-28', classificacao, origem: 'ponto' as const }]
    : [];
  const store = {
    ativasEm: vi.fn().mockResolvedValue(ocupantes),
    ferias: vi.fn().mockResolvedValue([]),
    inserirAvulsa: vi.fn().mockResolvedValue(undefined),
    converter: vi.fn().mockResolvedValue(undefined),
  };
  return { store, service: new SuspensaoAvulsaService(store) };
}

describe('SuspensaoAvulsaService', () => {
  it('grava os dias sem precisar de falta', async () => {
    const { store, service } = cenario();
    const { mensagem } = await service.lancar(pessoa, pedido);
    expect(store.inserirAvulsa).toHaveBeenCalledWith(pessoa, ['2026-11-27', '2026-11-28']);
    expect(mensagem).toContain('Volta em 30/11');
  });

  it('transforma a falta pendente do dia em suspensão', async () => {
    const { store, service } = cenario('pendente');
    const { ids } = await service.lancar(pessoa, pedido);
    expect(store.inserirAvulsa).toHaveBeenCalledWith(pessoa, ['2026-11-27']);
    expect(store.converter).toHaveBeenCalledWith(null, ['f28']);
    expect(ids).toEqual(['f28']);
  });

  it('não passa por cima de falta já classificada', async () => {
    const { store, service } = cenario('justificada');
    await expect(service.lancar(pessoa, pedido)).rejects.toThrow('28/11');
    expect(store.inserirAvulsa).not.toHaveBeenCalled();
  });
});
