import { describe, expect, it } from 'vitest';
import { SuspensaoPlanejador, type FaltaOrigem, type SuspensaoDiaLancado } from './suspensao-plano';

const planejador = new SuspensaoPlanejador();

function dia(id: string, data: string, classificacao: string, origem: FaltaOrigem = 'manual'): SuspensaoDiaLancado {
  return { id, data, classificacao, origem };
}

describe('SuspensaoPlanejador', () => {
  it('aproveita a falta automática do ponto e cria só o dia que falta', () => {
    const plano = planejador.planejar(
      ['2026-12-02', '2026-12-03'],
      [],
      [dia('auto', '2026-12-02', 'pendente', 'ponto')],
    );
    expect(plano).toEqual({ inserir: ['2026-12-03'], converter: ['auto'], cancelar: [], reabrir: [], conflitos: [] });
  });

  it('não passa por cima de falta já classificada', () => {
    const plano = planejador.planejar(['2026-12-02'], [], [dia('atestado', '2026-12-02', 'justificada')]);
    expect(plano.conflitos).toEqual(['2026-12-02']);
    expect(plano.inserir).toEqual([]);
  });

  it('ao diminuir os dias, cancela o que criou e reabre o que já existia', () => {
    const criada = dia('criada', '2026-12-03', 'suspensao', 'suspensao');
    const ponto = dia('ponto', '2026-12-04', 'suspensao', 'ponto');
    const mantida = dia('mantida', '2026-12-02', 'suspensao', 'suspensao');
    const plano = planejador.planejar(['2026-12-02'], [mantida, criada, ponto], [mantida]);
    expect(plano).toEqual({ inserir: [], converter: [], cancelar: ['criada'], reabrir: ['ponto'], conflitos: [] });
  });

  it('não mexe no dia que alguém reclassificou depois', () => {
    const plano = planejador.planejar([], [dia('x', '2026-12-02', 'justificada', 'suspensao')], []);
    expect(plano.cancelar).toEqual([]);
    expect(plano.reabrir).toEqual([]);
  });
});
