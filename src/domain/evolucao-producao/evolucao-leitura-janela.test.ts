import { describe, expect, it } from 'vitest';
import { ordensForaDaJanela } from './evolucao-leitura-janela';

describe('ordens fora da janela de lotes', () => {
  const ordens = [
    { id: 'dentro', data: '2026-12-01' },
    { id: 'antes', data: '2026-09-01' },
    { id: 'depois', data: '2026-12-12' },
  ];

  it('pede complemento só da ordem cuja data cai fora do intervalo já lido', () => {
    expect(ordensForaDaJanela(ordens, '2026-09-21', '2026-12-12').map((ordem) => ordem.id)).toEqual([
      'antes',
      'depois',
    ]);
  });

  it('não pede complemento quando a janela cobre todas as ordens', () => {
    expect(ordensForaDaJanela(ordens.slice(0, 1), '2026-09-21', '2026-12-12')).toEqual([]);
  });
});