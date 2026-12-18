import { describe, expect, it } from 'vitest';
import {
  diaTemObservacao,
  ordenarPacotes,
  produtosSemPacote,
  resumoDosPacotes,
  situacaoDoMesmoPao,
  type DiaPacote,
} from './reclamacao-dia';

function pacote(id: string, extra: Partial<DiaPacote> = {}): DiaPacote {
  return {
    id,
    produtoId: id,
    produtoNome: `Pão ${id}`,
    situacao: 'em_observacao',
    tipo: null,
    locais: [],
    dias: 10,
    observacoes: [],
    ...extra,
  };
}

const bom = pacote('bom');
const mofado = pacote('mofado', { situacao: 'mofou', tipo: 'mofo' });
const seco = pacote('seco', { situacao: 'mofou', tipo: 'aspecto_visual' });

describe('dia de fabricação', () => {
  it('conta só o mofo, não o aspecto visual', () => {
    expect(resumoDosPacotes([])).toBe('Sem pacote');
    expect(resumoDosPacotes([bom])).toBe('0 de 1 mofou');
    expect(resumoDosPacotes([bom, seco])).toBe('0 de 2 mofaram');
    expect(resumoDosPacotes([bom, seco, mofado])).toBe('1 de 3 mofou');
  });

  it('compara com o pão reclamado', () => {
    const pacotes = [bom, mofado, seco];
    expect(situacaoDoMesmoPao(pacotes, 'outro')).toBe('nao_acompanhado');
    expect(situacaoDoMesmoPao(pacotes, 'mofado')).toBe('mofou');
    expect(situacaoDoMesmoPao(pacotes, 'seco')).toBe('nao_conforme');
    expect(situacaoDoMesmoPao(pacotes, 'bom')).toBe('sem_mofo');
  });

  it('aponta o pão reclamado que ninguém acompanhou', () => {
    const reclamados = [
      { id: 'bom', nome: 'Pão bom' },
      { id: 'outro', nome: 'Outro' },
    ];
    expect(produtosSemPacote([bom], reclamados)).toEqual([{ id: 'outro', nome: 'Outro' }]);
    expect(ordenarPacotes([seco, mofado, bom], reclamados).map((p) => p.id)).toEqual([
      'bom',
      'mofado',
      'seco',
    ]);
  });

  it('sinaliza observação de qualquer origem', () => {
    const vazio = { data: '2026-11-30', clima: null, contexto: null, pacotes: [bom], embalagem: [] };
    expect(diaTemObservacao(vazio)).toBe(false);
    expect(diaTemObservacao({ ...vazio, contexto: 'Obra' })).toBe(true);
    expect(
      diaTemObservacao({ ...vazio, pacotes: [pacote('x', { observacoes: ['Seco'] })] }),
    ).toBe(true);
  });
});
