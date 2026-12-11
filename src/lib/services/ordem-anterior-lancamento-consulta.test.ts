import { describe, expect, it } from 'vitest';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import {
  OrdemAnteriorLancamentoConsulta,
  type OrdemAnteriorFonte,
} from './ordem-anterior-lancamento-consulta';

const agora = new Date('2026-12-11T15:00:00.000Z');

function ordem(parcial: Partial<OrdemProducaoRecord> & Pick<OrdemProducaoRecord, 'id'>): OrdemProducaoRecord {
  return {
    dataProducao: '2026-12-11',
    dataFabricacaoEtiqueta: '2026-12-11',
    ordemPlanejamento: 2,
    produtoId: 'pao',
    assadeiraId: '60',
    tipoEstoqueId: 'valepan',
    observacao: '',
    assadeiras: 40,
    quantidade: { caixas: 20, pacotes: 0, unidades: 800, kg: 0 },
    fermentacaoFinalizada: false,
    fermentacaoMetaConfirmada: null,
    fermentacaoFinalizadaEm: null,
    fornoFinalizada: false,
    fornoMetaConfirmada: null,
    fornoFinalizadaEm: null,
    embalagemFinalizada: false,
    embalagemMetaConfirmada: null,
    embalagemFinalizadaEm: null,
    createdAt: agora.toISOString(),
    updatedAt: agora.toISOString(),
    ...parcial,
  } as OrdemProducaoRecord;
}

function fonte(parcial: Partial<OrdemAnteriorFonte> = {}): OrdemAnteriorFonte & { chamadas: number } {
  const base: OrdemAnteriorFonte & { chamadas: number } = {
    chamadas: 0,
    async lotesAnteriores() {
      base.chamadas += 1;
      return [];
    },
    async quantidades() {
      base.chamadas += 1;
      return new Map();
    },
    async ordens() {
      base.chamadas += 1;
      return [];
    },
    async apresentacao() {
      base.chamadas += 1;
      return { produto: 'HB Brioche 60g', temMultiplasAssadeirasCadastradas: false, assadeiraCtx: null };
    },
  };
  return Object.assign(base, parcial);
}

describe('OrdemAnteriorLancamentoConsulta', () => {
  it('forno com lote de 1 hora pergunta e marca a ordem antiga', async () => {
    const aberta = ordem({ id: 'hoje' });
    const antiga = ordem({ id: 'ontem', dataProducao: '2026-12-10', ordemPlanejamento: 1, assadeiras: 34 });
    const loteEm = new Date(agora.getTime() - 60 * 60 * 1000).toISOString();
    const f = fonte({
      async lotesAnteriores(desde, ate) {
        expect(desde).toBe(new Date(agora.getTime() - 6 * 60 * 60 * 1000).toISOString());
        expect(ate).toBe(new Date(agora.getTime() + 1).toISOString());
        return [{ ordemProducaoId: 'ontem', produzidoEm: loteEm }];
      },
      async ordens(ids) {
        expect(ids.sort()).toEqual(['hoje', 'ontem']);
        return [aberta, antiga];
      },
      async quantidades() {
        return new Map([
          ['hoje', { anterior: { assadeiras: 0, unidades: 0 }, atualForno: { assadeiras: 0, unidades: 0 }, embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 } }],
          ['ontem', { anterior: { assadeiras: 34, unidades: 0 }, atualForno: { assadeiras: 20, unidades: 0 }, embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 } }],
        ]);
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'forno',
      ordem: aberta,
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
    });
    expect(resultado.tipo).toBe('perguntar');
    if (resultado.tipo !== 'perguntar') return;
    expect(resultado.cartoes.map((c) => c.ordemProducaoId)).toEqual(['ontem', 'hoje']);
    expect(resultado.cartoes[0]?.marcada).toBe(true);
  });

  it('lote no instante de 6 horas grava direto', async () => {
    const aberta = ordem({ id: 'hoje' });
    const antiga = ordem({ id: 'limite', dataProducao: '2026-12-10' });
    const f = fonte({
      async lotesAnteriores() {
        return [{ ordemProducaoId: 'limite', produzidoEm: new Date(agora.getTime() - 6 * 60 * 60 * 1000).toISOString() }];
      },
      async ordens() {
        return [aberta, antiga];
      },
      async quantidades() {
        return new Map([
          ['limite', { anterior: { assadeiras: 10, unidades: 0 }, atualForno: { assadeiras: 0, unidades: 0 }, embalagem: { caixas: 0, pacotes: 0, unidades: 0, kg: 0 } }],
        ]);
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'forno',
      ordem: aberta,
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
    });
    expect(resultado).toEqual({ tipo: 'gravar' });
  });

  it('destino confirmado não lê a fonte', async () => {
    const f = fonte({
      async lotesAnteriores() {
        throw new Error('não devia ler');
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'forno',
      ordem: ordem({ id: 'hoje' }),
      agora,
      destinoConfirmado: true,
      somenteVerificar: false,
    });
    expect(resultado).toEqual({ tipo: 'gravar' });
    expect(f.chamadas).toBe(0);
  });

  it('embalagem pergunta quando 100 cx são menos que 130 cx do forno', async () => {
    const aberta = ordem({ id: 'hoje' });
    const antiga = ordem({ id: 'ontem', dataProducao: '2026-12-10', quantidade: { caixas: 130, pacotes: 0, unidades: 0, kg: 0 } });
    const f = fonte({
      async lotesAnteriores() {
        return [{ ordemProducaoId: 'ontem', produzidoEm: new Date(agora.getTime() - 60_000).toISOString() }];
      },
      async ordens() {
        return [aberta, antiga];
      },
      async quantidades() {
        return new Map([
          ['ontem', { anterior: { assadeiras: 260, unidades: 0 }, atualForno: { assadeiras: 260, unidades: 0 }, embalagem: { caixas: 100, pacotes: 0, unidades: 0, kg: 0 } }],
        ]);
      },
      async apresentacao() {
        return {
          produto: 'HB Brioche 60g',
          temMultiplasAssadeirasCadastradas: false,
          assadeiraCtx: { unidadesPorAssadeira: 1, boxUnits: 2 },
        };
      },
    });
    const resultado = await new OrdemAnteriorLancamentoConsulta(f).avaliar({
      etapa: 'embalagem',
      ordem: aberta,
      agora,
      destinoConfirmado: false,
      somenteVerificar: false,
    });
    expect(resultado.tipo).toBe('perguntar');
  });
});
