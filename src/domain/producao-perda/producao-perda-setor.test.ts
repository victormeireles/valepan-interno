import { describe, expect, it } from 'vitest';
import { mensagemSetorAusente } from './producao-perda-mensagens';
import { PERDA_SETOR_NOME, resolverSetor } from './producao-perda-setor';
import type { ProducaoPerdaEtapa } from './producao-perda-types';

describe('setor de perda de produção', () => {
  it('mapeia cada etapa ao nome exato do setor', () => {
    const etapas: ProducaoPerdaEtapa[] = ['fermentacao', 'forno', 'embalagem'];
    expect(etapas.map((etapa) => PERDA_SETOR_NOME[etapa])).toEqual([
      'Produção',
      'Forno',
      'Embalagem',
    ]);
  });

  it('devolve o id quando há um único setor ativo Produção na fermentação', () => {
    const resultado = resolverSetor('fermentacao', [
      { id: 'setor-inativo', nome: 'Produção', ativo: false },
      { id: 'setor-prod', nome: 'Produção', ativo: true },
      { id: 'setor-forno', nome: 'Forno', ativo: true },
    ]);

    expect(resultado).toEqual({ ok: true, setorId: 'setor-prod' });
  });

  it('ignora setor inativo', () => {
    const resultado = resolverSetor('fermentacao', [
      { id: 'setor-inativo', nome: 'Produção', ativo: false },
    ]);

    expect(resultado).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Produção em Pessoas para lançar perdas.',
    });
  });

  it('devolve mensagem com o nome do mapa quando não há setor ativo', () => {
    expect(resolverSetor('fermentacao', [])).toEqual({
      ok: false,
      mensagem: mensagemSetorAusente('Produção'),
    });
    expect(resolverSetor('forno', [])).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Forno em Pessoas para lançar perdas.',
    });
    expect(resolverSetor('embalagem', [])).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Embalagem em Pessoas para lançar perdas.',
    });
  });

  it('devolve mensagem com o nome do mapa quando há dois setores ativos iguais', () => {
    expect(
      resolverSetor('fermentacao', [
        { id: 's1', nome: 'Produção', ativo: true },
        { id: 's2', nome: 'Produção', ativo: true },
      ]),
    ).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Produção em Pessoas para lançar perdas.',
    });

    expect(
      resolverSetor('forno', [
        { id: 'f1', nome: 'Forno', ativo: true },
        { id: 'f2', nome: 'Forno', ativo: true },
      ]),
    ).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Forno em Pessoas para lançar perdas.',
    });

    expect(
      resolverSetor('embalagem', [
        { id: 'e1', nome: 'Embalagem', ativo: true },
        { id: 'e2', nome: 'Embalagem', ativo: true },
      ]),
    ).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Embalagem em Pessoas para lançar perdas.',
    });
  });

  it('não aceita nome parecido sem correspondência exata', () => {
    expect(
      resolverSetor('fermentacao', [
        { id: 's1', nome: 'Producao', ativo: true },
        { id: 's2', nome: 'produção', ativo: true },
      ]),
    ).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Produção em Pessoas para lançar perdas.',
    });

    expect(
      resolverSetor('forno', [{ id: 'f1', nome: 'Forno 1', ativo: true }]),
    ).toEqual({
      ok: false,
      mensagem: 'Cadastre o setor Forno em Pessoas para lançar perdas.',
    });
  });
});
