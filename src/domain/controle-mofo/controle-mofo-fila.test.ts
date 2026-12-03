import { describe, expect, it } from 'vitest';
import { ControleMofoFila, type PacoteFilaEntrada } from './controle-mofo-fila';

const fila = new ControleMofoFila();
const segunda = new Date('2026-12-07T15:00:00Z');

function pacote(parcial: Partial<PacoteFilaEntrada> & Pick<PacoteFilaEntrada, 'id'>): PacoteFilaEntrada {
  return {
    situacao: 'em_observacao',
    criadoEm: '2026-12-04T12:00:00Z',
    olhadas: [],
    ...parcial,
  };
}

describe('ControleMofoFila', () => {
  it('lançamento de hoje sai da fila do dia', () => {
    const agora = new Date('2026-12-02T15:00:00Z');
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        criadoEm: '2026-12-02T14:00:00Z',
        olhadas: [{ olhadoEm: '2026-12-02T14:00:00Z', tipo: 'lancamento' }],
      }),
    ], agora);
    expect(resultado.conferidosHoje).toEqual(['a']);
    expect(resultado.hoje).toEqual([]);
    expect(resultado.atrasados).toEqual([]);
  });

  it('sexta olhada não atrasa a segunda', () => {
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        olhadas: [{ olhadoEm: '2026-12-04T18:00:00Z', tipo: 'conforme' }],
      }),
    ], segunda);
    expect(resultado.hoje).toEqual(['a']);
    expect(resultado.atrasados).toEqual([]);
  });

  it('pular a quarta deixa atrasado na quinta', () => {
    const quinta = new Date('2026-12-03T15:00:00Z');
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        criadoEm: '2026-12-01T12:00:00Z',
        olhadas: [{ olhadoEm: '2026-12-01T18:00:00Z', tipo: 'conforme' }],
      }),
    ], quinta);
    expect(resultado.atrasados).toEqual(['a']);
  });

  it('conforme no sábado não dispensa a segunda', () => {
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        olhadas: [{ olhadoEm: '2026-12-05T18:00:00Z', tipo: 'conforme' }],
      }),
    ], segunda);
    expect(resultado.atrasados).toEqual(['a']);
  });

  it('mofo e encerramento ficam fora da fila', () => {
    const resultado = fila.classificar([
      pacote({ id: 'm', situacao: 'mofou' }),
      pacote({ id: 'e', situacao: 'encerrado' }),
    ], segunda);
    expect(resultado).toEqual({ atrasados: [], hoje: [], conferidosHoje: [] });
  });

  it('olhada de hoje vai para conferidos mesmo com atraso', () => {
    const resultado = fila.classificar([
      pacote({
        id: 'a',
        olhadas: [{ olhadoEm: '2026-12-07T18:00:00Z', tipo: 'conforme' }],
      }),
    ], segunda);
    expect(resultado.conferidosHoje).toEqual(['a']);
    expect(resultado.atrasados).toEqual([]);
  });
});
