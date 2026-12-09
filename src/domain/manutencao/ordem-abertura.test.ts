import { describe, expect, it } from 'vitest';
import { OrdemAbertura, type AberturaEntrada } from './ordem-abertura';

const maquinaAtiva = { id: 'maq-1', ativo: true, setorId: 'setor-forno' };
const setorAtivo = { id: 'setor-forno', operacional: true };

function entrada(parcial: Partial<AberturaEntrada> = {}): AberturaEntrada {
  return {
    maquinaId: 'maq-1',
    setorId: '',
    urgencia: 'maquina_parou',
    tipoProblema: 'mecanico',
    descricao: 'Correia solta',
    ...parcial,
  };
}

describe('OrdemAbertura', () => {
  const abertura = new OrdemAbertura();

  it('recusa máquina ausente', () => {
    expect(abertura.validar(entrada(), null, null, 'todos')).toEqual({
      ok: false,
      mensagem: 'Máquina não encontrada.',
    });
  });

  it('recusa máquina inativa', () => {
    expect(
      abertura.validar(entrada(), { ...maquinaAtiva, ativo: false }, null, 'todos'),
    ).toEqual({ ok: false, mensagem: 'Máquina inativa.' });
  });

  it('recusa máquina de setor fora da lista', () => {
    expect(abertura.validar(entrada(), maquinaAtiva, null, ['setor-embalagem'])).toEqual({
      ok: false,
      mensagem: 'Escolha uma máquina de um setor liberado.',
    });
  });

  it('recusa descrição vazia', () => {
    expect(abertura.validar(entrada({ descricao: '' }), maquinaAtiva, null, 'todos')).toEqual({
      ok: false,
      mensagem: 'Informe a descrição.',
    });
    expect(abertura.validar(entrada({ descricao: '   ' }), maquinaAtiva, null, 'todos')).toEqual({
      ok: false,
      mensagem: 'Informe a descrição.',
    });
  });

  it('recusa urgência inválida', () => {
    const urgencia = 'baixa' as AberturaEntrada['urgencia'];
    expect(abertura.validar(entrada({ urgencia }), maquinaAtiva, null, 'todos')).toEqual({
      ok: false,
      mensagem: 'Informe a urgência.',
    });
  });

  it('recusa tipo de problema inválido', () => {
    const tipoProblema = 'hidraulico' as AberturaEntrada['tipoProblema'];
    expect(abertura.validar(entrada({ tipoProblema }), maquinaAtiva, null, 'todos')).toEqual({
      ok: false,
      mensagem: 'Informe o tipo de problema.',
    });
  });

  it('aceita higienização como tipo de problema', () => {
    expect(
      abertura.validar(entrada({ tipoProblema: 'higienizacao' }), maquinaAtiva, null, 'todos'),
    ).toMatchObject({ ok: true, descricao: 'Correia solta' });
  });

  it('aceita contaminação como urgência', () => {
    expect(
      abertura.validar(entrada({ urgencia: 'contaminacao' }), maquinaAtiva, null, 'todos'),
    ).toMatchObject({ ok: true, descricao: 'Correia solta' });
  });

  it('aceita máquina ativa de qualquer setor quando a visão é todos', () => {
    expect(abertura.validar(entrada(), maquinaAtiva, null, 'todos')).toEqual({
      ok: true,
      escopo: 'maquina',
      maquinaId: 'maq-1',
      setorId: 'setor-forno',
      descricao: 'Correia solta',
    });
  });

  it('aceita o setor liberado e devolve a descrição aparada', () => {
    expect(
      abertura.validar(
        entrada({ descricao: '  Correia solta  ' }),
        maquinaAtiva,
        null,
        ['setor-forno'],
      ),
    ).toEqual({
      ok: true,
      escopo: 'maquina',
      maquinaId: 'maq-1',
      setorId: 'setor-forno',
      descricao: 'Correia solta',
    });
  });

  it('aceita setor operacional sem máquina', () => {
    expect(
      abertura.validar(
        entrada({ maquinaId: '', setorId: 'setor-forno' }),
        null,
        setorAtivo,
        ['setor-forno'],
      ),
    ).toEqual({
      ok: true,
      escopo: 'setor',
      maquinaId: null,
      setorId: 'setor-forno',
      descricao: 'Correia solta',
    });
  });

  it('recusa setor ausente, inativo ou fora da lista', () => {
    const semMaquina = entrada({ maquinaId: '', setorId: 'setor-forno' });
    expect(abertura.validar(entrada({ maquinaId: '' }), null, null, 'todos')).toEqual({
      ok: false,
      mensagem: 'Selecione o setor.',
    });
    expect(abertura.validar(semMaquina, null, null, 'todos')).toEqual({
      ok: false,
      mensagem: 'Setor não encontrado.',
    });
    expect(
      abertura.validar(semMaquina, null, { ...setorAtivo, operacional: false }, 'todos'),
    ).toEqual({ ok: false, mensagem: 'Setor inativo.' });
    expect(abertura.validar(semMaquina, null, setorAtivo, ['setor-embalagem'])).toEqual({
      ok: false,
      mensagem: 'Escolha um setor liberado.',
    });
  });

  it('aceita a fábrica inteira só quando a visão é todos', () => {
    const fabrica = entrada({ maquinaId: '', setorId: 'fabrica' });
    expect(abertura.validar(fabrica, null, null, 'todos')).toEqual({
      ok: true,
      escopo: 'fabrica',
      maquinaId: null,
      setorId: null,
      descricao: 'Correia solta',
    });
    expect(abertura.validar(fabrica, null, null, ['setor-forno'])).toEqual({
      ok: false,
      mensagem: 'Escolha um setor liberado.',
    });
  });
});
