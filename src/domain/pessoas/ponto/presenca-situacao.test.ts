import { describe, expect, it } from 'vitest';
import type { HorarioTurnoDia } from './ponto-jornada';
import type { PontoPresencaStatus } from './ponto-presenca-motor';
import { PresencaAtualidade } from './presenca-atualidade';
import { PresencaSetorResumidor } from './presenca-setor-resumo';
import { PresencaSituacaoClassificador } from './presenca-situacao';

function semana(inicio: string, fim: string): HorarioTurnoDia[] {
  return [1, 2, 3, 4, 5].map((dia) => ({ dia, inicio, fim, terminaDiaSeguinte: fim <= inicio, situacao: 'definido' }));
}

type Extra = { faltas?: string[]; suspensoes?: string[]; ferias?: string[]; hora?: string };

function classificar(status: PontoPresencaStatus, horarios: HorarioTurnoDia[], extra: Extra = {}) {
  return new PresencaSituacaoClassificador().classificar({
    status,
    horarios,
    faltas: extra.faltas ?? [],
    suspensoes: extra.suspensoes ?? [],
    emFerias: (data) => (extra.ferias ?? []).includes(data),
    referencia: new Date(`2026-12-16T${extra.hora ?? '10:04'}:00-03:00`),
  });
}

describe('PresencaSituacaoClassificador', () => {
  it('só chama de atrasado quem já deveria ter entrado', () => {
    expect(classificar('sem_entrada', semana('09:00', '18:00'))).toMatchObject({
      situacao: 'atrasado',
      minutosAtraso: 64,
      esperado: true,
    });
    expect(classificar('sem_entrada', semana('12:00', '21:00'))).toMatchObject({ situacao: 'a_iniciar', esperado: false });
  });

  it('dá dez minutos de tolerância na entrada', () => {
    expect(classificar('sem_entrada', semana('10:00', '19:00')).situacao).toBe('a_iniciar');
    expect(classificar('sem_entrada', semana('10:00', '19:00'), { hora: '10:10' }).situacao).toBe('atrasado');
  });

  it('duas horas sem bater deixa de ser atraso', () => {
    const turno = semana('08:00', '17:00');
    expect(classificar('sem_entrada', turno, { hora: '09:59' }).situacao).toBe('atrasado');
    expect(classificar('sem_entrada', turno, { hora: '10:00' })).toMatchObject({ situacao: 'nao_veio', esperado: false });
  });

  it('suspenso aparece como suspenso, não como falta', () => {
    const dia = ['2026-12-16'];
    expect(classificar('sem_entrada', semana('07:00', '16:00'), { faltas: dia, suspensoes: dia }).situacao).toBe('suspenso');
  });

  it('turno da noite já encerrado sem batida é "não veio"', () => {
    expect(classificar('sem_entrada', semana('22:00', '08:00'))).toMatchObject({ situacao: 'nao_veio', esperado: false });
  });

  it('férias e falta lançada saem da atenção', () => {
    const turno = semana('07:00', '16:00');
    expect(classificar('sem_entrada', turno, { ferias: ['2026-12-16'] }).situacao).toBe('ferias');
    expect(classificar('sem_entrada', turno, { faltas: ['2026-12-16'] }).situacao).toBe('falta');
    expect(classificar('sem_entrada', semana('22:00', '08:00'), { faltas: ['2026-12-15'] }).situacao).toBe('falta');
  });

  it('pede para conferir a saída uma hora depois do fim do turno', () => {
    expect(classificar('presente', semana('00:00', '09:00')).conferirSaida).toBe(true);
    expect(classificar('presente', semana('00:00', '09:00'), { hora: '09:30' }).conferirSaida).toBe(false);
  });
});

describe('PresencaSetorResumidor', () => {
  it('compara presentes com esperados e separa quem está fora do horário', () => {
    const item = { setorNome: 'Forno', setorOrdem: 1 };
    const [forno, lata] = new PresencaSetorResumidor().resumir([
      { setorNome: 'Lata', setorOrdem: 2, situacao: 'a_iniciar', esperado: false },
      { ...item, situacao: 'presente', esperado: true },
      { ...item, situacao: 'intervalo', esperado: true },
      { ...item, situacao: 'atrasado', esperado: true },
      { ...item, situacao: 'presente', esperado: false },
    ]);
    expect(forno).toEqual({ setorNome: 'Forno', esperados: 3, noTurno: 2, foraDoHorario: 1, intervalo: 1, atrasados: 1 });
    expect(new PresencaSetorResumidor().emAtividade(lata)).toBe(false);
  });
});

describe('PresencaAtualidade', () => {
  const atualidade = new PresencaAtualidade();

  it('avisa depois de quinze minutos', () => {
    const sync = '2026-12-16T13:04:00Z';
    expect(atualidade.atrasada(sync, '2026-12-16T13:19:00Z')).toBe(false);
    expect(atualidade.atrasada(sync, '2026-12-16T13:20:00Z')).toBe(true);
  });

  it('escreve a duração em linguagem curta', () => {
    expect([5, 60, 304, 1500, 3000].map((minutos) => atualidade.duracao(minutos))).toEqual([
      '5 min',
      '1h',
      '5h04',
      '1 dia',
      '2 dias',
    ]);
  });
});
