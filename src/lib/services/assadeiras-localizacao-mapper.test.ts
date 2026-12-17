import { describe, expect, it } from 'vitest';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import type { ProductDTO } from '@/lib/services/products/supabase-product-service';
import { AssadeirasLocalizacaoMapper, type AssadeiraOpFontes } from './assadeiras-localizacao-mapper';

const ordem = {
  id: 'op-1',
  assadeiraId: 'a1',
  assadeiras: 100,
  dataProducao: '2026-12-17',
  observacao: '',
  quantidade: { caixas: 50, pacotes: 0, unidades: 2400, kg: 0 },
  fornoFinalizada: false,
  embalagemFinalizada: false,
} as OrdemProducaoRecord;

const produto = {
  id: 'p1',
  nome: 'HB Brioche 65g',
  categoriaId: 'hamburguer',
  boxUnits: 48,
  packageUnits: 6,
  unidadesAssadeira: 24,
} as ProductDTO;

function fontes(parcial: Partial<AssadeiraOpFontes> = {}): AssadeiraOpFontes {
  return {
    ordem,
    produto,
    categoriasComEmbalagem: new Set(['hamburguer']),
    unidadesPadraoAssadeira: 24,
    fermentacao: [],
    forno: [],
    embalagem: [],
    ...parcial,
  };
}

const mapper = new AssadeirasLocalizacaoMapper();

describe('AssadeirasLocalizacaoMapper', () => {
  it('converte caixas e pacotes embalados em assadeiras', () => {
    const op = mapper.toOp(
      fontes({
        embalagem: [
          {
            id: 'e1',
            pedidoEmbalagemId: 'op-1',
            produtoId: 'p1',
            dataPedido: '2026-12-17',
            produzidoEm: '2026-12-17T12:00:00Z',
            turno: 1,
            quantidade: { caixas: 10, pacotes: 4, unidades: 0, kg: 0 },
          },
        ],
      }),
    );
    expect(op.embaladas).toBe(21);
    expect(op.lancaEmbalagem).toBe(true);
  });

  it('converte lote lançado em unidades', () => {
    const lote = {
      id: 'f1',
      ordemProducaoId: 'op-1',
      assadeiras: 0,
      unidades: 240,
      produzidoEm: '2026-12-17T12:00:00Z',
      turno: 1 as const,
    };
    expect(mapper.toOp(fontes({ forno: [lote] })).forno[0].assadeiras).toBe(10);
  });

  it('marca categoria que não lança embalagem', () => {
    const op = mapper.toOp(fontes({ categoriasComEmbalagem: new Set() }));
    expect(op.lancaEmbalagem).toBe(false);
  });
});
