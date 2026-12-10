import { describe, expect, it } from 'vitest';
import type { BarraDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade-serie';
import { ControleMofoDurabilidadeDetalhe } from './controle-mofo-durabilidade-detalhe';

const detalhe = new ControleMofoDurabilidadeDetalhe();

function barra(parcial: Pick<BarraDurabilidade, 'dataProducao' | 'dias' | 'resultado'>): BarraDurabilidade {
  return {
    pacoteId: '1',
    produtoNome: 'Pão',
    criadoEm: '2026-12-10T12:00:00.000Z',
    ...parcial,
  };
}

describe('ControleMofoDurabilidadeDetalhe', () => {
  it('monta as seis frases', () => {
    expect(detalhe.frase(barra({ dataProducao: '2026-12-10', dias: 0, resultado: 'conforme' }))).toBe(
      'Pão · 10/12/2026 · lançado hoje',
    );
    expect(detalhe.frase(barra({ dataProducao: '2026-12-09', dias: 1, resultado: 'conforme' }))).toBe(
      'Pão · 09/12/2026 · já dura 1 dia',
    );
    expect(detalhe.frase(barra({ dataProducao: '2026-12-02', dias: 8, resultado: 'conforme' }))).toBe(
      'Pão · 02/12/2026 · já dura 8 dias',
    );
    expect(detalhe.frase(barra({ dataProducao: '2026-12-10', dias: 0, resultado: 'mofo' }))).toBe(
      'Pão · 10/12/2026 · 0 dias · Mofo',
    );
    expect(detalhe.frase(barra({ dataProducao: '2026-12-09', dias: 1, resultado: 'aspecto_visual' }))).toBe(
      'Pão · 09/12/2026 · 1 dia · Aspecto visual',
    );
    expect(detalhe.frase(barra({ dataProducao: '2026-11-28', dias: 12, resultado: 'outro' }))).toBe(
      'Pão · 28/11/2026 · 12 dias · Outro',
    );
  });
});
