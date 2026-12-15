import { describe, expect, it } from 'vitest';
import { FaltaQuadroRecente, type FaltaQuadroDia } from './falta-quadro-recente';

describe('FaltaQuadroRecente', () => {
  const recente = new FaltaQuadroRecente();

  it('abre a janela 30 dias antes de hoje, inclusive', () => {
    expect(recente.periodo('2026-12-15')).toEqual({ inicio: '2026-11-15', fim: '2026-12-15' });
  });

  it('agrupa os períodos e a punição de cada colaborador', () => {
    const mapa = recente.porCodigo([
      dia('VP-0119', '2026-11-16', 'advertencia'),
      dia('VP-0119', '2026-11-17', 'advertencia'),
      dia('VP-0119', '2026-11-18', 'suspensao'),
      dia('VP-0002', '2026-11-16', null),
    ]);

    expect(mapa.get('VP-0119')).toEqual([
      { rotulo: '16–17/11', marca: 'advertencia', anexo: false },
      { rotulo: '18/11', marca: 'suspensao', anexo: false },
    ]);
    expect(mapa.get('VP-0002')).toEqual([{ rotulo: '16/11', marca: 'nenhuma', anexo: false }]);
  });

  it('ignora falta cancelada e colaborador sem código', () => {
    const mapa = recente.porCodigo([
      { ...dia('VP-0119', '2026-11-16', 'advertencia'), cancelada: true },
      dia('', '2026-11-16', 'advertencia'),
    ]);

    expect(mapa.size).toBe(0);
  });
});

function dia(codigo: string, data: string, medida: string | null): FaltaQuadroDia {
  return { codigo, data, medida, classificacao: 'injustificada', cancelada: false };
}
