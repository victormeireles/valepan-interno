import { describe, expect, it } from 'vitest';
import { QuadroSetoresVisiveis } from './quadro-setores-visiveis';

const producao = {
  setorNome: 'Produção',
  turnos: [
    { turnoCodigo: 'PRO-M', operacional: true },
    { turnoCodigo: 'PRO-ADM', operacional: false },
  ],
};
const comercial = {
  setorNome: 'Comercial',
  turnos: [{ turnoCodigo: 'COM', operacional: false }],
};
const vazio = { setorNome: 'Novo', turnos: [] as { turnoCodigo: string; operacional: boolean }[] };

describe('QuadroSetoresVisiveis', () => {
  const filtro = new QuadroSetoresVisiveis();

  it('mantém todos os setores no total', () => {
    expect(filtro.aplicar([producao, comercial, vazio], 'total')).toEqual([producao, comercial, vazio]);
  });

  it('esconde setores sem turno operacional e os turnos que não são operacionais', () => {
    expect(filtro.aplicar([producao, comercial, vazio], 'operacional')).toEqual([
      { setorNome: 'Produção', turnos: [{ turnoCodigo: 'PRO-M', operacional: true }] },
    ]);
  });
});
