import type {
  AssadeiraLote,
  AssadeiraOp,
} from '@/domain/assadeiras-localizacao/assadeiras-localizacao-types';
import type { OrdemProducaoRecord } from '@/domain/types/ordem-producao';
import type {
  FluxoEmbLoteLeitura,
  FluxoEtapaLoteLeitura,
} from '@/lib/services/fluxo-lote-leitura';
import type { ProductDTO } from '@/lib/services/products/supabase-product-service';

export type AssadeiraOpFontes = {
  ordem: OrdemProducaoRecord;
  produto: ProductDTO | undefined;
  categoriasComEmbalagem: ReadonlySet<string>;
  unidadesPadraoAssadeira: number | null;
  fermentacao: FluxoEtapaLoteLeitura[];
  forno: FluxoEtapaLoteLeitura[];
  embalagem: FluxoEmbLoteLeitura[];
};

/** Converte os lançamentos de uma OP (assadeiras, caixas, pacotes) para assadeiras. */
export class AssadeirasLocalizacaoMapper {
  toOp(fontes: AssadeiraOpFontes): AssadeiraOp {
    const { ordem, produto } = fontes;
    const porAssadeira = this.unidadesPorAssadeira(fontes);
    return {
      id: ordem.id,
      assadeiraId: ordem.assadeiraId,
      produtoNome: produto?.nome ?? 'Produto inativo',
      observacao: ordem.observacao ?? '',
      dataProducao: ordem.dataProducao,
      fornoFinalizada: ordem.fornoFinalizada,
      embalagemFinalizada: ordem.embalagemFinalizada,
      lancaEmbalagem:
        !produto?.categoriaId || fontes.categoriasComEmbalagem.has(produto.categoriaId),
      fermentacao: fontes.fermentacao.map((lote) => toLote(lote, porAssadeira)),
      forno: fontes.forno.map((lote) => toLote(lote, porAssadeira)),
      embaladas: emAssadeiras(this.unidadesEmbaladas(fontes), porAssadeira),
    };
  }

  /** A própria OP guarda o fator usado no planejamento; o cadastro é reserva. */
  private unidadesPorAssadeira({
    ordem,
    produto,
    unidadesPadraoAssadeira,
  }: AssadeiraOpFontes): number {
    if (ordem.assadeiras > 0 && ordem.quantidade.unidades > 0) {
      return ordem.quantidade.unidades / ordem.assadeiras;
    }
    return produto?.unidadesAssadeira ?? unidadesPadraoAssadeira ?? 0;
  }

  private unidadesEmbaladas({ ordem, produto, embalagem }: AssadeiraOpFontes): number {
    const { caixas, unidades } = ordem.quantidade;
    const porCaixa = produto?.boxUnits ?? (caixas > 0 ? unidades / caixas : 0);
    const porPacote = produto?.packageUnits ?? 0;
    return embalagem.reduce(
      (total, { quantidade }) =>
        total +
        quantidade.caixas * porCaixa +
        quantidade.pacotes * porPacote +
        quantidade.unidades,
      0,
    );
  }
}

function toLote(lote: FluxoEtapaLoteLeitura, porAssadeira: number): AssadeiraLote {
  return {
    produzidoEm: lote.produzidoEm,
    assadeiras: lote.assadeiras > 0 ? lote.assadeiras : emAssadeiras(lote.unidades, porAssadeira),
  };
}

function emAssadeiras(unidades: number, porAssadeira: number): number {
  return porAssadeira > 0 ? unidades / porAssadeira : 0;
}
