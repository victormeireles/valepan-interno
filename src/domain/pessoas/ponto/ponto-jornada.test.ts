import { describe, expect, it } from 'vitest';
import { PontoBatidaClassificador } from './ponto-batida-classificador';
import { PontoJornadaCalendario, type HorarioTurnoDia } from './ponto-jornada';
import { PontoPresencaPessoa } from './ponto-presenca-pessoa';

function semana(inicio: string, fim: string): HorarioTurnoDia[] {
  return [1, 2, 3, 4, 5].map((dia) => ({ dia, inicio, fim, terminaDiaSeguinte: fim <= inicio, situacao: 'definido' }));
}

const em = (texto: string) => new Date(`2026-12-${texto}:00-03:00`);
const desde = em('14T00:00');

function classificar(horarios: HorarioTurnoDia[], horas: string[]) {
  const marcas = horas.map((hora, nsr) => ({ nsr, batidoEm: em(hora) }));
  return new PontoBatidaClassificador().classificar(marcas, horarios, desde);
}

function presenca(horarios: HorarioTurnoDia[], horas: string[], asOf: string) {
  const estado = new PontoPresencaPessoa().estado(classificar(horarios, horas), horarios, em(asOf));
  return estado?.status ?? null;
}

describe('PontoJornadaCalendario', () => {
  const jornadas = new PontoJornadaCalendario();

  it('de manhã ainda está na jornada que começou na noite anterior', () => {
    expect(jornadas.noInstante(semana('22:00', '08:00'), em('16T08:03'))?.data).toBe('2026-12-15');
  });

  it('batida pouco antes da meia-noite é do turno das 00h', () => {
    expect(jornadas.noInstante(semana('00:00', '09:00'), em('15T23:55'))?.data).toBe('2026-12-16');
  });

  it('não tem jornada no meio do fim de semana', () => {
    expect(jornadas.noInstante(semana('07:00', '16:00'), em('19T12:00'))).toBeNull();
  });
});

describe('presença pelo turno', () => {
  const noite = semana('22:00', '08:00');
  const madrugada = semana('00:00', '09:00');
  const cedo = semana('05:00', '14:00');

  it('turno da noite: a batida da manhã é saída, e à noite volta a ser entrada', () => {
    const horas = ['15T21:58', '16T02:00', '16T03:00', '16T08:03'];
    expect(classificar(noite, horas).map((marca) => marca.tipo)).toEqual([
      'entrada',
      'saida_intervalo',
      'volta_intervalo',
      'saida',
    ]);
    expect(presenca(noite, horas.slice(0, 1), '16T01:00')).toBe('presente');
    expect(presenca(noite, horas, '16T08:39')).toBe('saiu');
    expect(presenca(noite, [...horas, '16T21:59'], '16T22:30')).toBe('presente');
  });

  it('sem bater intervalo, a segunda batida perto do fim é saída', () => {
    expect(presenca(noite, ['15T21:58', '16T08:03'], '16T08:39')).toBe('saiu');
  });

  it('sem bater a volta do intervalo, a batida depois do turno é saída', () => {
    expect(presenca(semana('21:00', '07:00'), ['15T21:16', '16T02:02', '16T07:47'], '16T10:04')).toBe('saiu');
  });

  it('turno das 00h: intervalo depois das 05:00 não confunde a ordem', () => {
    const horas = ['15T23:56', '16T05:20', '16T05:58'];
    expect(presenca(madrugada, horas.slice(0, 2), '16T05:30')).toBe('intervalo');
    expect(presenca(madrugada, horas, '16T08:39')).toBe('presente');
  });

  it('turno das 05h: quem bate antes das 05:00 não se perde', () => {
    expect(presenca(cedo, ['16T04:57'], '16T08:39')).toBe('presente');
  });

  it('sem batida na jornada fica sem entrada; no fim de semana fica de fora', () => {
    expect(presenca(cedo, [], '16T08:39')).toBe('sem_entrada');
    expect(presenca(cedo, [], '19T12:00')).toBeNull();
    expect(presenca(cedo, ['19T08:00'], '19T12:00')).toBe('presente');
  });
});

describe('PontoBatidaClassificador', () => {
  it('junta batidas repetidas no mesmo minuto', () => {
    expect(classificar(semana('07:00', '16:00'), ['16T07:01', '16T07:01'])).toHaveLength(1);
  });

  it('não regrava a jornada que começou antes do período baixado', () => {
    const domingoNoite = [{ dia: 0, inicio: '22:00', fim: '08:00', terminaDiaSeguinte: true, situacao: 'definido' }];
    expect(classificar(domingoNoite, ['14T08:02'])).toEqual([]);
  });
});
