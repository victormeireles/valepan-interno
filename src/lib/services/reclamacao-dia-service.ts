import {
  controleMofoRepository,
  type ControleMofoRepository,
} from '@/data/controle-mofo/ControleMofoRepository';
import type { PacoteMofoLeitura } from '@/data/controle-mofo/controle-mofo-consulta';
import { ReclamacaoEmbalagemObservacaoRepository } from '@/data/reclamacoes/ReclamacaoEmbalagemObservacaoRepository';
import { ControleMofoDurabilidade } from '@/domain/controle-mofo/controle-mofo-durabilidade';
import { hojeSaoPauloIso } from '@/domain/insumos/insumo-compra-data-offset';
import type { DiaPacote, ReclamacaoDia } from '@/domain/reclamacoes/reclamacao-dia';

type ControleDeLotes = Pick<
  ControleMofoRepository,
  'listarPacotesPorDatas' | 'listarClimaPorDatas' | 'listarContextos'
>;

export class ReclamacaoDiaService {
  constructor(
    private readonly controle: ControleDeLotes,
    private readonly embalagem: Pick<ReclamacaoEmbalagemObservacaoRepository, 'listPorDatas'>,
    private readonly durabilidade = new ControleMofoDurabilidade(),
  ) {}

  async listar(datas: string[], hoje: string = hojeSaoPauloIso()): Promise<ReclamacaoDia[]> {
    const unicas = [...new Set(datas)];
    if (unicas.length === 0) return [];
    const [pacotes, climas, contextos, observacoes] = await Promise.all([
      this.controle.listarPacotesPorDatas(unicas),
      this.controle.listarClimaPorDatas(unicas),
      this.controle.listarContextos(unicas),
      this.embalagem.listPorDatas(unicas),
    ]);

    return unicas.map((data) => ({
      data,
      clima: climas.find((clima) => clima.data === data) ?? null,
      contexto: contextos.find((contexto) => contexto.data === data)?.contexto ?? null,
      pacotes: pacotes
        .filter((pacote) => pacote.dataProducao === data)
        .map((pacote) => this.mapPacote(pacote, hoje)),
      embalagem: observacoes
        .filter((observacao) => observacao.data === data)
        .map(({ id, produtoNome, texto }) => ({ id, produtoNome, texto })),
    }));
  }

  private mapPacote(pacote: PacoteMofoLeitura, hoje: string): DiaPacote {
    const { situacao, dataProducao, dataMofo } = pacote;
    return {
      id: pacote.id,
      produtoId: pacote.produtoId,
      produtoNome: pacote.produtoNome,
      situacao,
      tipo: pacote.naoConformidadeTipo,
      locais: pacote.mofoLocais,
      dias:
        situacao === 'em_observacao'
          ? this.durabilidade.idade(dataProducao, hoje)
          : this.durabilidade.durabilidade(situacao, dataProducao, dataMofo),
      observacoes: [
        pacote.observacaoLancamento,
        pacote.observacaoMofo,
        pacote.observacaoEncerramento,
      ].filter((texto): texto is string => texto != null),
    };
  }
}

export const reclamacaoDiaService = new ReclamacaoDiaService(
  controleMofoRepository,
  new ReclamacaoEmbalagemObservacaoRepository(),
);
