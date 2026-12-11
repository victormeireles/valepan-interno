import { describe, expect, it } from 'vitest';
import { controleMofoBuscaTexto, type PacoteBuscavel } from './controle-mofo-busca-texto';

const busca = controleMofoBuscaTexto;

function pacote(parcial: Partial<PacoteBuscavel> & Pick<PacoteBuscavel, 'produtoNome' | 'situacao'>): PacoteBuscavel {
  return {
    observacaoLancamento: null,
    observacaoMofo: null,
    observacaoEncerramento: null,
    ...parcial,
  };
}

describe('ControleMofoBuscaTexto', () => {
  it('mostra a nota da situação e ignora texto vazio', () => {
    expect(busca.nota(pacote({
      produtoNome: 'Pão australiano',
      situacao: 'em_observacao',
      observacaoLancamento: '  fundo do forno  ',
      observacaoMofo: 'mofo',
    }))).toBe('fundo do forno');
    expect(busca.nota(pacote({
      produtoNome: 'Pão australiano',
      situacao: 'mofou',
      observacaoLancamento: 'fundo do forno',
      observacaoMofo: 'mancha em cima',
    }))).toBe('mancha em cima');
    expect(busca.nota(pacote({
      produtoNome: 'Pão australiano',
      situacao: 'encerrado',
      observacaoLancamento: 'fundo do forno',
      observacaoEncerramento: 'não achou a amostra',
    }))).toBe('não achou a amostra');
    expect(busca.nota(pacote({ produtoNome: 'Pão', situacao: 'em_observacao', observacaoLancamento: '   ' }))).toBeNull();
  });

  it('acha produto ou observação sem acento e sem diferenciar maiúsculas', () => {
    const pacotes = [
      pacote({ produtoNome: 'Pão Australiano', situacao: 'em_observacao', observacaoLancamento: 'guardar amostra do fundo' }),
      pacote({ produtoNome: 'Brioche', situacao: 'em_observacao', observacaoLancamento: 'sem nota útil' }),
    ];
    expect(busca.filtrar(pacotes, 'pao').map((item) => item.produtoNome)).toEqual(['Pão Australiano']);
    expect(busca.filtrar(pacotes, 'FUNDO').map((item) => item.produtoNome)).toEqual(['Pão Australiano']);
    expect(busca.filtrar(pacotes, '   ').map((item) => item.produtoNome)).toEqual(['Pão Australiano', 'Brioche']);
  });

  it('exige todas as palavras e ignora nota de outra situação', () => {
    const pacotes = [
      pacote({
        produtoNome: 'Pão de hamburger',
        situacao: 'mofou',
        observacaoLancamento: 'amostra do fundo',
        observacaoMofo: 'casca seca',
      }),
    ];
    expect(busca.filtrar(pacotes, 'pao seca')).toHaveLength(1);
    expect(busca.filtrar(pacotes, 'fundo')).toHaveLength(0);
  });

  it('escreve a contagem e o vazio da busca', () => {
    expect(busca.textoContagem(1)).toBe('1 pacote');
    expect(busca.textoContagem(3)).toBe('3 pacotes');
    expect(busca.textoVazio()).toContain('nome do produto');
  });

  it('encontra o que houve no dia de produção', () => {
    const lista = [
      pacote({ produtoNome: 'Brioche', situacao: 'mofou', contextoDia: 'obra na câmara' }),
      pacote({ produtoNome: 'Brioche', situacao: 'em_observacao', contextoDia: null }),
    ];
    expect(busca.filtrar(lista, 'obra').map((item) => item.situacao)).toEqual(['mofou']);
  });
});
