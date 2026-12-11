import { describe, expect, it } from 'vitest';
import type { OrigemEmbalagem } from '@/domain/evolucao-producao/evolucao-tipos';
import { fatiasEmbalagem, origemEmbalagemVazia, totalEmbalagem } from './evolucao-embalagem-fatias';

describe('fatias da embalagem', () => {
  it('nomeia OP do dia, OP anterior e sem OP, e soma os valores arredondados', () => {
    const origem = origemEmbalagemVazia();
    origem.plano.medidas.lt = 2369.4;
    origem.recuperacao.medidas.lt = 471.6;
    const fatias = fatiasEmbalagem(origem, 'lt');
    expect(fatias.map((fatia) => fatia.rotulo)).toEqual(['OP do dia', 'OP anterior', 'Sem OP']);
    expect(totalEmbalagem(fatias)).toBe(2369 + 472);
  });

  it('inclui OP posterior só quando há volume', () => {
    const origem = comPosterior();
    const rotulos = fatiasEmbalagem(origem, 'lt').map((fatia) => fatia.rotulo);
    expect(rotulos).toContain('OP posterior');
  });
});

function comPosterior(): OrigemEmbalagem {
  const origem = origemEmbalagemVazia();
  origem.posterior.paes = 48;
  origem.posterior.medidas.lt = 2;
  return origem;
}
