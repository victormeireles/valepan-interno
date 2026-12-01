import { describe, expect, it } from 'vitest';
import { mensagemSucessoPerda } from './producao-perda-mensagens';

describe('mensagemSucessoPerda', () => {
  const inicio = '2026-11-25';
  const fim = '2026-12-01';

  it('perda criada dentro do período diz que foi lançada', () => {
    expect(mensagemSucessoPerda('criada', '2026-12-01', inicio, fim)).toBe('Perda lançada.');
  });

  it('perda atualizada dentro do período diz que foi atualizada', () => {
    expect(mensagemSucessoPerda('atualizada', '2026-12-01', inicio, fim)).toBe(
      'Perda atualizada.',
    );
  });

  it('perda criada fora do período avisa que a data está fora do filtro', () => {
    expect(mensagemSucessoPerda('criada', '2026-11-01', inicio, fim)).toBe(
      'Perda salva. A data está fora do período filtrado.',
    );
  });

  it('perda atualizada fora do período usa o mesmo aviso', () => {
    expect(mensagemSucessoPerda('atualizada', '2026-12-02', inicio, fim)).toBe(
      'Perda salva. A data está fora do período filtrado.',
    );
  });

  it('as datas limite do período contam como dentro', () => {
    expect(mensagemSucessoPerda('criada', inicio, inicio, fim)).toBe('Perda lançada.');
    expect(mensagemSucessoPerda('criada', fim, inicio, fim)).toBe('Perda lançada.');
  });
});
