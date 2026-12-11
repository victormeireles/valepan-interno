import { describe, expect, it } from 'vitest';
import {
  ControleMofoDurabilidadeSerie,
  type PacoteDurabilidadeEntrada,
} from './controle-mofo-durabilidade-serie';

const HOJE = '2026-12-10';
const serie = new ControleMofoDurabilidadeSerie();

function pacote(
  parcial: Partial<PacoteDurabilidadeEntrada> &
    Pick<PacoteDurabilidadeEntrada, 'id' | 'dataProducao' | 'situacao'>,
): PacoteDurabilidadeEntrada {
  return {
    produtoNome: 'Pão',
    criadoEm: `${parcial.dataProducao}T12:00:00.000Z`,
    dataMofo: null,
    naoConformidadeTipo: null,
    ...parcial,
  };
}

describe('ControleMofoDurabilidadeSerie', () => {
  it('não cria coluna em dia sem pacote', () => {
    const resultado = serie.montar(
      [pacote({ id: 'vivo', dataProducao: '2026-12-02', situacao: 'em_observacao' })],
      HOJE,
    );
    expect(resultado.colunas.map((coluna) => coluna.data)).toEqual(['2026-12-02']);
  });

  it('mostra o fim de semana que tem pacote', () => {
    const resultado = serie.montar(
      [pacote({ id: 'sab', dataProducao: '2026-12-05', situacao: 'em_observacao' })],
      HOJE,
    );
    const sabado = resultado.colunas.find((coluna) => coluna.data === '2026-12-05');
    expect(sabado?.barras.map((barra) => barra.pacoteId)).toEqual(['sab']);
  });

  it('não cria barra de encerrado', () => {
    const resultado = serie.montar(
      [
        pacote({ id: 'sexta', dataProducao: '2026-12-04', situacao: 'encerrado' }),
        pacote({ id: 'sab', dataProducao: '2026-12-05', situacao: 'encerrado' }),
      ],
      HOJE,
    );
    expect(resultado.colunas).toEqual([]);
    expect(resultado.vazia).toBe(true);
  });

  it('usa idade no conforme e durabilidade com o tipo no não conforme', () => {
    const resultado = serie.montar(
      [
        pacote({ id: 'vivo', dataProducao: '2026-12-02', situacao: 'em_observacao' }),
        pacote({
          id: 'mofo',
          dataProducao: '2026-12-01',
          situacao: 'mofou',
          dataMofo: '2026-12-09',
          naoConformidadeTipo: 'mofo',
        }),
        pacote({
          id: 'visual',
          dataProducao: '2026-12-03',
          situacao: 'mofou',
          dataMofo: '2026-12-04',
          naoConformidadeTipo: 'aspecto_visual',
        }),
        pacote({
          id: 'outro',
          dataProducao: '2026-12-08',
          situacao: 'mofou',
          dataMofo: '2026-12-08',
          naoConformidadeTipo: 'outro',
        }),
      ],
      HOJE,
    );
    const porId = new Map(
      resultado.colunas.flatMap((coluna) => coluna.barras.map((barra) => [barra.pacoteId, barra])),
    );
    expect(porId.get('vivo')).toMatchObject({ dias: 8, resultado: 'conforme' });
    expect(porId.get('mofo')).toMatchObject({ dias: 8, resultado: 'mofo' });
    expect(porId.get('visual')).toMatchObject({ dias: 1, resultado: 'aspecto_visual' });
    expect(porId.get('outro')).toMatchObject({ dias: 0, resultado: 'outro' });
  });

  it('pula não conforme sem data ou sem tipo e mantém o vizinho', () => {
    const resultado = serie.montar(
      [
        pacote({ id: 'sem-data', dataProducao: '2026-12-03', situacao: 'mofou' }),
        pacote({
          id: 'sem-tipo',
          dataProducao: '2026-12-03',
          situacao: 'mofou',
          dataMofo: '2026-12-04',
        }),
        pacote({ id: 'vizinho', dataProducao: '2026-12-03', situacao: 'em_observacao' }),
      ],
      HOJE,
    );
    const dia = resultado.colunas.find((coluna) => coluna.data === '2026-12-03');
    expect(dia?.barras.map((barra) => barra.pacoteId)).toEqual(['vizinho']);
  });

  it('ordena o dia por criadoEm e desempata por id', () => {
    const resultado = serie.montar(
      [
        pacote({
          id: 'tarde',
          dataProducao: '2026-12-08',
          situacao: 'em_observacao',
          criadoEm: '2026-12-08T15:00:00.000Z',
        }),
        pacote({
          id: 'b',
          dataProducao: '2026-12-08',
          situacao: 'em_observacao',
          criadoEm: '2026-12-08T10:00:00.000Z',
        }),
        pacote({
          id: 'a',
          dataProducao: '2026-12-08',
          situacao: 'em_observacao',
          criadoEm: '2026-12-08T10:00:00.000Z',
        }),
      ],
      HOJE,
    );
    const dia = resultado.colunas.find((coluna) => coluna.data === '2026-12-08');
    expect(dia?.barras.map((barra) => barra.pacoteId)).toEqual(['a', 'b', 'tarde']);
  });

  it('guarda zero e usa o maior valor na escala, no mínimo 1', () => {
    const soZero = serie.montar(
      [pacote({ id: 'hoje', dataProducao: HOJE, situacao: 'em_observacao' })],
      HOJE,
    );
    expect(soZero.vazia).toBe(false);
    expect(soZero.colunas.at(-1)?.barras[0]?.dias).toBe(0);
    expect(soZero.escalaMax).toBe(1);

    const altos = serie.montar(
      [
        pacote({
          id: 'baixo',
          dataProducao: '2026-12-07',
          situacao: 'mofou',
          dataMofo: '2026-12-10',
          naoConformidadeTipo: 'mofo',
        }),
        pacote({
          id: 'alto',
          dataProducao: '2026-11-26',
          situacao: 'mofou',
          dataMofo: '2026-12-10',
          naoConformidadeTipo: 'mofo',
        }),
      ],
      HOJE,
    );
    expect(altos.escalaMax).toBe(14);
  });

  it('ignora pacote anterior à janela', () => {
    const resultado = serie.montar(
      [pacote({ id: 'velho', dataProducao: '2026-11-10', situacao: 'em_observacao' })],
      HOJE,
    );
    const ids = resultado.colunas.flatMap((coluna) => coluna.barras.map((barra) => barra.pacoteId));
    expect(ids).toEqual([]);
    expect(resultado.vazia).toBe(true);
  });
});
