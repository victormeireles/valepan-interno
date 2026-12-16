import { describe, expect, it, vi } from 'vitest';
import type { BatidaGravacao } from '@/data/pessoas/ponto/PessoasPontoStore';
import { RhidBatidasSync } from './rhid-batidas-sync';

describe('RhidBatidasSync', () => {
  it('baixa desde anteontem e grava a noite inteira de quem tem PIS com zero', async () => {
    const linha = (nsr: number, data: string, hora: string) =>
      `${String(nsr).padStart(9, '0')}3${data}${hora}001234567890`;
    const corpo = [linha(1, '15122026', '2158'), linha(2, '16122026', '0803')].join('\r\n');
    const baixar = vi.fn(async () => corpo);
    const gravadas: BatidaGravacao[] = [];
    const horarios = [{ dia: 2, inicio: '22:00', fim: '08:00', terminaDiaSeguinte: true, situacao: 'definido' }];
    const sync = new RhidBatidasSync(
      { primeiroDeviceId: async () => 7, baixar },
      {
        mapaPis: async () => new Map([['01234567890', 191]]),
        mapaColaboradorPorRhid: async () => new Map([[191, 'colab']]),
        gravarBatidas: async (batidas) => gravadas.push(...batidas),
      },
      { porColaborador: async () => new Map([['colab', { setorId: 's', setorNome: 'Lata', horarios }]]) },
    );

    expect(await sync.executar(new Date('2026-12-16T08:39:00-03:00'))).toBe(2);
    expect(baixar).toHaveBeenCalledWith(7, '2026-12-14', '2026-12-16');
    expect(gravadas.map((batida) => batida.tipo)).toEqual(['entrada', 'saida']);
  });
});
