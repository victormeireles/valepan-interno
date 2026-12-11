import { describe, expect, it } from 'vitest';
import { controleMofoApresentacao } from './controle-mofo-apresentacao';
import { controleMofoNumero } from './controle-mofo-numero';
import type { ClimaDiaTela } from './controle-mofo-tipos';

const tela = controleMofoApresentacao;
const diaCheio: ClimaDiaTela = {
  data: '2026-11-01',
  tempMin: 18,
  tempMax: 34,
  chuvaMm: 0,
  chuvaRotulo: 'sem_chuva',
  calorForte: true,
};

describe('ControleMofoApresentacao', () => {
  it('escreve a idade em dias', () => {
    expect(tela.idadeTexto('2026-12-01', '2026-12-02')).toBe('há 1 dia');
    expect(tela.idadeTexto('2026-12-01', '2026-12-04')).toBe('há 3 dias');
  });

  it('escolhe durabilidade, idade ou vazio conforme a situação', () => {
    expect(tela.diasHistorico('encerrado', '2026-12-01', null, '2026-12-10')).toBeNull();
    expect(tela.diasHistorico('em_observacao', '2026-12-01', null, '2026-12-10')).toBe(9);
    expect(tela.diasHistorico('mofou', '2026-12-01', '2026-12-06', '2026-12-10')).toBe(5);
  });

  it('junta o mofo ao lugar na coluna de tipo', () => {
    expect(tela.rotuloNaoConformidade('mofo', ['em_cima'])).toBe('Mofo em cima');
    expect(tela.rotuloNaoConformidade('mofo', ['lateral'])).toBe('Mofo na lateral');
    expect(tela.rotuloNaoConformidade('mofo', ['embaixo'])).toBe('Mofo embaixo');
    expect(tela.rotuloNaoConformidade('mofo', ['dentro'])).toBe('Mofo dentro');
    expect(tela.rotuloNaoConformidade('mofo', ['em_cima', 'lateral'])).toBe('Mofo em cima e na lateral');
    expect(tela.rotuloNaoConformidade('mofo', ['em_cima', 'lateral', 'dentro'])).toBe(
      'Mofo em cima, na lateral e dentro',
    );
    expect(tela.rotuloNaoConformidade('mofo', [])).toBe('Mofo');
    expect(tela.rotuloNaoConformidade('aspecto_visual', [])).toBe('Aspecto visual');
    expect(tela.rotuloNaoConformidade(null, [])).toBeNull();
  });

  it('rotula o clima da produção ou marca sem clima', () => {
    expect(tela.rotuloClima(undefined)).toBe('sem clima');
    expect(tela.rotuloClima({ ...diaCheio, tempMin: null })).toBe('sem clima');
    expect(tela.rotuloClima(diaCheio)).toBe('Sem chuva, calor forte');
  });

  it('escolhe o ícone da chuva e a legenda com mínima, máxima e milímetros', () => {
    expect(tela.marcadorClima(undefined)).toMatchObject({ icone: 'vazio', rotulo: 'Sem clima' });
    expect(tela.marcadorClima(diaCheio)).toMatchObject({
      icone: 'sol',
      calor: true,
      rotulo: 'Sem chuva, calor forte',
      minima: '18 °C',
      maxima: '34 °C',
      milimetros: '0 mm',
    });
    const moderada = tela.marcadorClima({
      ...diaCheio,
      chuvaRotulo: 'moderada',
      calorForte: false,
      chuvaMm: 13.8,
      tempMin: 21,
      tempMax: 28,
    });
    expect(moderada.icone).toBe('moderada');
    expect(tela.legendaClima(moderada)).toBe('Chuva moderada. Mínima 21 °C, máxima 28 °C, chuva 13,8 mm.');
    expect(tela.marcadorClima({ ...diaCheio, chuvaRotulo: 'forte', calorForte: false }).icone).toBe('forte');
    expect(tela.legendaClima(tela.marcadorClima(undefined))).toBe('Sem clima');
  });

  it('lista só os dias da janela sem os três números', () => {
    expect(tela.diasSemClima(['2026-11-01', '2026-11-02'], { '2026-11-01': diaCheio })).toEqual([
      '2026-11-02',
    ]);
    expect(tela.textoDiasSemClima(1)).toBe('1 dia sem clima');
    expect(tela.textoDiasSemClima(4)).toBe('4 dias sem clima');
  });

  it('escreve o dia da fila e o resumo vazio', () => {
    expect(tela.textoDia('2026-12-03')).toBe('quinta-feira, 3 de dezembro');
    expect(tela.resumoFila(0, 0, 0)).toBe('0 atrasados · 0 para hoje · 0 conferidos');
    expect(tela.resumoFila(1, 1, 1)).toBe('1 atrasado · 1 para hoje · 1 conferido');
  });

  it('separa não conforme e encerrado', () => {
    const pacotes = [
      { id: 'a', situacao: 'mofou' as const, produtoId: 'p1', dataProducao: '2026-12-01', naoConformidadeTipo: 'mofo' as const },
      { id: 'b', situacao: 'em_observacao' as const, produtoId: 'p1', dataProducao: '2026-12-01', naoConformidadeTipo: null },
      { id: 'c', situacao: 'encerrado' as const, produtoId: 'p1', dataProducao: '2026-12-01', naoConformidadeTipo: null },
    ];
    const vazio = { tipo: '' as const, produtoId: '', de: '', ate: '' };
    expect(tela.filtrarHistorico(pacotes, 'mofou', vazio).map((pacote) => pacote.id)).toEqual(['a']);
    expect(tela.filtrarHistorico(pacotes, 'encerrado', vazio).map((pacote) => pacote.id)).toEqual(['c']);
  });

  it('filtra produto e intervalo de produção', () => {
    const pacotes = [
      { id: 'a', situacao: 'mofou' as const, produtoId: 'p1', dataProducao: '2026-12-01', naoConformidadeTipo: 'mofo' as const },
      { id: 'b', situacao: 'mofou' as const, produtoId: 'p2', dataProducao: '2026-12-03', naoConformidadeTipo: null },
    ];
    const filtrados = tela.filtrarHistorico(pacotes, 'mofou', {
      tipo: '',
      produtoId: 'p1',
      de: '2026-12-01',
      ate: '2026-12-02',
    });
    expect(filtrados.map((pacote) => pacote.id)).toEqual(['a']);
  });

  it('filtra o tipo de não conformidade', () => {
    const pacotes = [
      { id: 'a', situacao: 'mofou' as const, produtoId: 'p1', dataProducao: '2026-12-01', naoConformidadeTipo: 'mofo' as const },
      { id: 'b', situacao: 'mofou' as const, produtoId: 'p1', dataProducao: '2026-12-01', naoConformidadeTipo: 'aspecto_visual' as const },
    ];
    const filtrados = tela.filtrarHistorico(pacotes, 'mofou', {
      tipo: 'aspecto_visual',
      produtoId: '',
      de: '',
      ate: '',
    });
    expect(filtrados.map((pacote) => pacote.id)).toEqual(['b']);
  });
});

describe('ControleMofoNumeroCampo', () => {
  it('limpa quando os três campos ficam vazios', () => {
    expect(controleMofoNumero.lerTrio('  ', '', '')).toEqual({ tipo: 'limpar' });
  });

  it('aceita vírgula e recusa trio incompleto', () => {
    expect(controleMofoNumero.lerTrio('18,5', '33', '4,2')).toEqual({
      tipo: 'salvar',
      tempMin: 18.5,
      tempMax: 33,
      chuvaMm: 4.2,
    });
    expect(controleMofoNumero.lerTrio('18', '', '1').tipo).toBe('erro');
  });
});
