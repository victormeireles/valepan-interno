import { describe, expect, it } from 'vitest';
import { EMBALAGEM_ETAPA_CONFIG } from '@/domain/embalagem/embalagem-etapa-adapter';
import { FERMENTACAO_ETAPA_CONFIG } from '@/domain/producao-etapa/fermentacao-etapa-adapter';
import { FORNO_ETAPA_CONFIG } from '@/domain/producao-etapa/forno-etapa-adapter';
import { SAIDAS_ETAPA_CONFIG } from '@/domain/saidas/saidas-etapa-adapter';

describe('presença nas telas de realizado', () => {
  it('liga fermentação, forno e embalagem ao mesmo recorte do quadro', () => {
    expect(FERMENTACAO_ETAPA_CONFIG.presencaEtapa).toBe('fermentacao');
    expect(FORNO_ETAPA_CONFIG.presencaEtapa).toBe('forno');
    expect(EMBALAGEM_ETAPA_CONFIG.presencaEtapa).toBe('embalagem');
  });

  it('não pede equipe em saídas, que não tem quadro de etapa', () => {
    expect(SAIDAS_ETAPA_CONFIG.presencaEtapa).toBeUndefined();
  });
});
