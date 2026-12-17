import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';
import { PessoasPontoFaltaAutomatica } from './pessoas-ponto-falta-automatica';
import type { AvaliacaoDecidida } from './pessoas-ponto-falta-avaliacao';

function avaliada(colaboradorId: string, decisao: AvaliacaoDecidida['decisao'], extra = {}): AvaliacaoDecidida {
  return {
    decisao,
    item: {
      colaboradorId,
      codigo: colaboradorId,
      nome: colaboradorId,
      setorNome: 'Forno',
      data: '2026-12-16',
      limite: '09:00',
      inicio: 0,
      bateu: false,
      lancada: false,
      jaBatiaPonto: true,
      ...extra,
    },
  };
}

describe('PessoasPontoFaltaAutomatica', () => {
  it('lança só o que foi decidido e desfaz a falta de quem chegou depois', async () => {
    const lancar = vi.fn(async (faltas: unknown[]) => faltas.length);
    const cancelarPorEntrada = vi.fn(async () => 1);
    const avaliacao = {
      executar: async () => [
        avaliada('ausente', 'lancar'),
        avaliada('sem-cadastro', 'conferir'),
        avaliada('chegou', 'nada', { bateu: true, lancada: true }),
        avaliada('presente', 'nada', { bateu: true }),
      ],
    };
    const servico = new PessoasPontoFaltaAutomatica({} as SupabaseClient, avaliacao, { lancar, cancelarPorEntrada });

    expect(await servico.executar(new Date())).toEqual({ lancadas: 1, canceladas: 1 });
    expect(lancar).toHaveBeenCalledWith([{ colaboradorId: 'ausente', data: '2026-12-16', limite: '09:00' }]);
    expect(cancelarPorEntrada).toHaveBeenCalledExactlyOnceWith('chegou', '2026-12-16');
  });
});
